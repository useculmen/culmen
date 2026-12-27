import "@culmen/css/app-shell.css";
import "@culmen/css/avatar-group.css";
import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/comments.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/toggle.css";
import "@culmen/css/whiteboard.css";
import {
  translateGroup,
  whiteboardMessages,
  type CommentThread,
  type NewCommentThread,
} from "@culmen/core";
import { createOperator } from "@culmen/core/engines/bridge";
import {
  agentsOnBoard,
  compareWhiteboards,
  itemLabel,
  objectsById,
  offerWhiteboard,
  placeWhiteboardItems,
  type WhiteboardPerson,
} from "@culmen/core/engines/whiteboard";
import { moonIcon, sunIcon } from "@culmen/icons";
import { AppShell } from "@culmen/solid/app-shell";
import { AvatarGroup } from "@culmen/solid/avatar-group";
import { Button } from "@culmen/solid/button";
import { ChangeReview } from "@culmen/solid/change-review";
import { Comments } from "@culmen/solid/comments";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { Tabs } from "@culmen/solid/tabs";
import { Text } from "@culmen/solid/text";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";
import { Toggle } from "@culmen/solid/toggle";
import { ToggleGroup } from "@culmen/solid/toggle-group";
import { Whiteboard } from "@culmen/solid/whiteboard";
import { createEffect, createMemo, createSignal, flush, For, onCleanup, Show } from "solid-js";
import * as Y from "yjs";
import { createBoardPlaces, viewOf, type View } from "./board/places.ts";
import { suggestNextSteps } from "./board/sample-agent.ts";
import { Outline } from "./panels/outline.tsx";
import { openBoard } from "./sync/board-doc.ts";
import type { Connect } from "./sync/connection.ts";
import { sampleUser, type User } from "./sync/people.ts";
import { createPresence } from "./sync/presence.ts";
import { connectTabs } from "./sync/tabs.ts";
import { openThreads } from "./sync/threads.ts";

const t = translateGroup(whiteboardMessages);

const panes = { outline: "Outline", board: "Board", discuss: "Discuss" } as const;

type Pane = keyof typeof panes;

const time = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function ThemeButton() {
  const { resolvedMode, setMode } = useTheme();
  const isDark = () => resolvedMode() === "dark";
  return (
    <IconButton
      icon={isDark() ? sunIcon : moonIcon}
      variant="ghost"
      aria-label={isDark() ? "Use light mode" : "Use dark mode"}
      onClick={() => setMode(isDark() ? "light" : "dark")}
    />
  );
}

export interface AppProps {
  connect?: Connect;
  user?: User;
}

const openDoc = ({ connect = connectTabs, user = sampleUser() }: AppProps) => {
  const doc = new Y.Doc();
  const boardDoc = openBoard(doc);
  const threadDoc = openThreads(doc, user, (at) => time.format(at));
  const connection = connect(doc);
  const presence = createPresence(connection.awareness, user);
  const [board, setBoard] = createSignal(boardDoc.board());
  const [threads, setThreads] = createSignal<readonly CommentThread[]>(threadDoc.threads());
  const stops = [
    boardDoc.subscribe(() => setBoard(boardDoc.board())),
    threadDoc.subscribe(() => setThreads(threadDoc.threads())),
  ];
  onCleanup(() => {
    for (const stop of stops) stop();
    connection.destroy();
    boardDoc.destroy();
    doc.destroy();
  });
  return { boardDoc, threadDoc, presence, board, threads };
};

const openAgent = (boardDoc: ReturnType<typeof openBoard>) => {
  const operator = createOperator();
  const [agents, setAgents] = createSignal<readonly WhiteboardPerson[]>([]);
  const [waiting, setWaiting] = createSignal(0);
  operator.offer(
    offerWhiteboard({
      read: boardDoc.board,
      write: (next) => {
        boardDoc.write(compareWhiteboards(boardDoc.board(), next));
        flush();
      },
    }),
  );
  const stop = operator.changes.subscribe(() => {
    setAgents(agentsOnBoard(operator.changes));
    setWaiting(
      operator.changes.changes().filter(({ status, covered }) => status === "open" && !covered)
        .length,
    );
  });
  onCleanup(() => {
    stop();
    operator.destroy();
  });
  return { operator, agents, waiting };
};

const createIsWide = () => {
  const query = matchMedia("(width >= 64rem)");
  const [isWide, setIsWide] = createSignal(query.matches);
  const follow = () => setIsWide(query.matches);
  query.addEventListener("change", follow);
  onCleanup(() => query.removeEventListener("change", follow));
  return isWide;
};

function TeamWhiteboard(props: AppProps) {
  const { boardDoc, threadDoc, presence, board, threads } = openDoc({ ...props });
  const { operator, agents, waiting } = openAgent(boardDoc);
  const [selected, setSelected] = createSignal<readonly string[]>([]);
  const [open, setOpen] = createSignal<readonly string[]>([]);
  const [view, setView] = createSignal<View>({ x: 64, y: 48, zoom: 0.65 });
  const isWide = createIsWide();
  const [pane, setPane] = createSignal<Pane>("board");
  const [tab, setTab] = createSignal("comments");
  const [current, setCurrent] = createSignal<string | null>(null);
  const [newThread, setNewThread] = createSignal<NewCommentThread | null>(null);
  let element: HTMLDivElement | undefined;
  let comments: HTMLElement | undefined;

  const items = createMemo(() => objectsById(board()));
  const selection = createMemo(() => selected().filter((id) => items().has(id)));
  const areas = createMemo(
    () => new Map(placeWhiteboardItems(board()).map((item) => [item.id, item])),
  );
  const shownThreads = createMemo(() =>
    threads().map((thread) =>
      thread.target === undefined || items().has(thread.target)
        ? thread
        : { ...thread, outdated: true },
    ),
  );

  const reveal = (id: string) => {
    const area = areas().get(id);
    if (!element || !area) return;
    const { clientWidth: width, clientHeight: height } = element;
    setView((last) => viewOf(area, { width, height }, last));
  };
  const { places, tell } = createBoardPlaces({
    element: () => element,
    view,
    areaOf: (id) => areas().get(id),
    reveal,
  });
  createEffect(
    () => [view(), areas()],
    () => tell(),
  );

  const choose = (ids: readonly string[]) => {
    setSelected(ids);
    presence.select(ids);
  };
  const chooseOnBoard = (ids: readonly string[]) => {
    choose(ids);
    const above = ids.flatMap((id) => {
      const found: string[] = [];
      let parent = items().get(id)?.parent;
      while (parent !== undefined && !found.includes(parent)) {
        found.push(parent);
        parent = items().get(parent)?.parent;
      }
      return found;
    });
    setOpen((last) => [...new Set([...last, ...above])]);
  };
  const chooseInOutline = (ids: readonly string[]) => {
    const added = ids.find((id) => !selection().includes(id)) ?? ids[0];
    choose(ids);
    if (added !== undefined) reveal(added);
  };
  const showPane = (next: Pane) => {
    setPane(next);
    flush();
    const first = selection()[0];
    if (next === "board" && first !== undefined) reveal(first);
  };

  const comment = () => {
    const all = items();
    const item = all.get(selection()[0] ?? "");
    const about = item && itemLabel(item, t, [], (id) => all.get(id));
    const started = newThread();
    setTab("comments");
    setPane("discuss");
    setNewThread({
      id: started?.id ?? crypto.randomUUID(),
      ...(item && { target: item.id }),
      ...(about !== undefined && { about }),
    });
    if (!started) return;
    flush();
    const field = comments?.querySelector<HTMLElement>(".culmen-prompt-editor__field");
    if (!field) return;
    field.focus();
    getSelection()?.selectAllChildren(field);
    getSelection()?.collapseToEnd();
  };
  const addComment = ({ threadId, body }: { threadId: string; body: string }) => {
    const started = newThread();
    threadDoc.add(started?.id === threadId ? started : { id: threadId }, body);
    if (started?.id !== threadId) return;
    setNewThread(null);
    setCurrent(threadId);
  };
  const suggest = async () => {
    setTab("changes");
    setPane("discuss");
    await suggestNextSteps(operator);
    const added = agents()[0]?.selection?.[0];
    if (added !== undefined) reveal(added);
  };

  return (
    <AppShell.Root>
      <div class="page">
        <header class="bar">
          <Heading level={1} size="sm" class="grow">
            The first day of a new customer
          </Heading>
          <AvatarGroup aria-label="People on this board" size="sm" people={presence.users()} />
          <Button size="sm" variant="outline" onClick={comment}>
            Comment
          </Button>
          <Button size="sm" variant="outline" onClick={suggest}>
            Suggest next steps
          </Button>
          <ThemeButton />
          <ToggleGroup
            class="switch"
            aria-label="Show"
            deselectable={false}
            value={[pane()]}
            onValueChange={([next]: string[]) => showPane(next as Pane)}
          >
            <For each={Object.entries(panes)}>
              {([value, label]) => (
                <Toggle value={value} variant="outline" size="sm">
                  {label}
                </Toggle>
              )}
            </For>
          </ToggleGroup>
        </header>
        <AppShell.Main class="panes">
          <div class="scroll" data-shown={pane() === "outline" ? "" : undefined}>
            <Outline
              board={board()}
              selection={selection()}
              open={open()}
              onOpenChange={setOpen}
              onChoose={chooseInOutline}
            />
          </div>
          <Whiteboard
            ref={(root: HTMLDivElement) => (element = root)}
            data-shown={pane() === "board" ? "" : undefined}
            aria-label="The first day of a new customer"
            board={board()}
            onBoardChange={(_, { change }) => boardDoc.write(change)}
            selection={selection()}
            onSelectionChange={chooseOnBoard}
            view={view()}
            onViewChange={setView}
            people={[...presence.others(), ...agents()]}
            onPointerChange={presence.point}
          />
          <Tabs.Root
            class="scroll"
            data-shown={pane() === "discuss" ? "" : undefined}
            value={tab()}
            onValueChange={(next: string | null) => next !== null && setTab(next)}
          >
            <Tabs.List aria-label="Discuss">
              <Tabs.Tab value="comments">Comments</Tabs.Tab>
              <Tabs.Tab value="changes">Changes</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="comments" keepMounted>
              <Comments
                ref={(root: HTMLElement) => (comments = root)}
                aria-label="Comments"
                threads={shownThreads()}
                places={isWide() ? places : undefined}
                newThread={newThread()}
                current={current()}
                onCurrentChange={setCurrent}
                onAdd={addComment}
                onDiscard={() => setNewThread(null)}
                onEdit={({ threadId, id, body }) => threadDoc.edit(threadId, id, body)}
                onDelete={({ threadId, id }) => threadDoc.remove(threadId, id)}
                onResolve={(id) => threadDoc.settle(id, true)}
                onReopen={(id) => threadDoc.settle(id, false)}
              />
            </Tabs.Panel>
            <Tabs.Panel value="changes" keepMounted>
              <ChangeReview staged={operator.changes} />
              <Show when={waiting() === 0}>
                <Text tone="muted">No change of an agent waits for you.</Text>
              </Show>
            </Tabs.Panel>
          </Tabs.Root>
        </AppShell.Main>
      </div>
    </AppShell.Root>
  );
}

export function App(props: AppProps) {
  return (
    <ThemeProvider>
      <TeamWhiteboard {...props} />
    </ThemeProvider>
  );
}
