import { createToaster } from "@culmen/solid/toast";
import { createContext, createSignal, onCleanup, untrack } from "solid-js";
import { openView, type SavedView } from "@culmen/core/engines/views";
import { addViewTile, type Tile, type ViewTile } from "../results/tiles.ts";
import type { Backend } from "./backend.ts";
import { startRun, triggersFor, type Run, type Ticket } from "./run.ts";
import { createQuestions } from "./questions.ts";
import { onSaved, readSaved, save, type Saved } from "./saved.ts";
import type { Workflow } from "./steps.ts";

const newestFirst = (runs: readonly Run[]) => runs.toSorted((a, b) => b.startedAt - a.startedAt);

export const createStudio = (backend: Backend) => {
  const saved = readSaved();
  const toaster = createToaster();
  const [draft, setDraft] = createSignal<Workflow>(saved.draft);
  const [published, setPublished] = createSignal<Workflow>(saved.published);
  const [tiles, setTiles] = createSignal<readonly Tile[]>(saved.tiles);
  const [views, setViews] = createSignal(
    Object.fromEntries(
      Object.entries(saved.views).filter(([id]) => saved.tiles.some((tile) => tile.id === id)),
    ),
  );
  const [runs, setRuns] = createSignal<readonly Run[]>([]);
  const [testId, setTestId] = createSignal<string | null>(null);
  const [history, setHistory] = createSignal<"loading" | "ready" | "failed">("loading");
  const [isPublishing, setPublishing] = createSignal(false);
  const keep = (change: Partial<Saved>) => {
    if (save(change)) toaster.dismiss("unsaved");
    else
      toaster.error("This browser did not save your change. It is lost when you close the page.", {
        id: "unsaved",
      });
  };
  const show = (run: Run) =>
    setRuns((all) =>
      all.some(({ id }) => id === run.id)
        ? all.map((other) => (other.id === run.id ? run : other))
        : newestFirst([run, ...all]),
    );
  const cancel = async (id: string) => {
    try {
      await backend.cancel(id);
    } catch {
      toaster.error("The run did not stop. Try again.");
    }
  };
  const test = () => runs().find(({ id }) => id === testId());
  const dropTest = () => {
    const run = untrack(test);
    if (!run) return;
    setTestId(null);
    if (run.status === "running") void cancel(run.id);
  };
  const start = (workflow: Workflow, ticket: Ticket, isTest = false) => {
    const run = startRun(ticket, { isTest });
    show(run);
    const send = async () => {
      try {
        await backend.start(run, workflow);
      } catch {
        setRuns((all) => all.filter(({ id }) => id !== run.id));
        setTestId((id) => (id === run.id ? null : id));
        toaster.error("The run did not start. Try again.");
      }
    };
    void send();
    return run.id;
  };

  const read = async () => {
    try {
      const past = await backend.read();
      setPublished(past.published);
      setRuns((now) =>
        newestFirst([
          ...now,
          ...past.runs.filter(({ id }) => now.every((other) => other.id !== id)),
        ]),
      );
      setHistory("ready");
    } catch {
      setHistory("failed");
    }
  };
  void read();
  onCleanup(
    onSaved(() => {
      const next = readSaved();
      if (JSON.stringify(next.draft) !== JSON.stringify(untrack(draft))) dropTest();
      setPublished(next.published);
      setDraft(next.draft);
      setTiles(next.tiles);
      setViews(next.views);
    }),
  );
  onCleanup(backend.onRun(show));

  const viewOf = (id: string) => {
    if (tiles().every((tile) => tile.id !== `view-${id}`)) return undefined;
    const opened = openView(views()[`view-${id}`]);
    return "view" in opened ? opened.view : undefined;
  };
  const liveRuns = () => runs().filter(({ isTest }) => !isTest);
  return {
    tickets: backend.tickets,
    toaster,
    draft,
    published,
    tiles,
    history,
    load: () => {
      setHistory("loading");
      void read();
    },
    isPublishing,
    runs: liveRuns,
    test,
    questions: createQuestions(backend, liveRuns, viewOf),
    change: (next: Workflow, { keepsTest = false } = {}) => {
      setDraft(next);
      keep({ draft: next });
      if (!keepsTest) dropTest();
    },
    publish: async () => {
      if (isPublishing()) return;
      const next = draft();
      setPublishing(true);
      try {
        await backend.publish(next);
        setPublished(next);
        keep({ published: next });
        toaster.success("The workflow is live. New tickets use it from now on.");
      } catch {
        toaster.error("The workflow was not published. Try again.");
      }
      setPublishing(false);
    },
    startTest: (ticket: Ticket) => setTestId(start(draft(), ticket, true)),
    runAgain: ({ ticket }: Run) => {
      if (triggersFor(published(), ticket).length > 0) return start(published(), ticket);
      toaster.error("No trigger of the live workflow starts for this ticket.");
      return null;
    },
    cancel,
    views,
    viewOf,
    keepView: (view: SavedView): ViewTile => {
      const id: ViewTile = `view-${view.id}`;
      const next = {
        tiles: addViewTile(tiles(), id, view.title),
        views: { ...views(), [id]: view },
      };
      setTiles(next.tiles);
      setViews(next.views);
      keep(next);
      return id;
    },
    changeView: (view: SavedView) => {
      const next = { ...views(), [`view-${view.id}`]: view };
      setViews(next);
      keep({ views: next });
    },
    changeTiles: (next: readonly Tile[], returned: Readonly<Record<string, unknown>> = {}) => {
      const all = { ...returned, ...views() };
      setTiles(next);
      setViews(all);
      keep({ tiles: next, views: all });
    },
  };
};

export type Studio = ReturnType<typeof createStudio>;

export const StudioContext = createContext<Studio>();
