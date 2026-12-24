import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/comments.css";
import "@culmen/css/stat.css";
import spec from "@culmen/core/specs/comments";
import {
  createElementPlaces,
  type CommentThread,
  type NewCommentThread,
  type ThreadComment,
} from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import { commentThreads } from "@culmen/conformance/samples/comments";
import { createSignal, For, onSettled, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Stat } from "../stat/stat.tsx";
import { Comments, type CommentsProps } from "./comments.tsx";

const people = [
  { value: "maya", label: "Maya Chen" },
  { value: "ben", label: "Ben Ito" },
  { value: "agent", label: "Design agent", description: "Answers and suggests changes" },
];

const update = (
  threads: readonly CommentThread[],
  threadId: string,
  change: (thread: CommentThread) => CommentThread,
) => threads.map((thread) => (thread.id === threadId ? change(thread) : thread));

const createThreads = (initial: readonly CommentThread[]) => {
  const [threads, setThreads] = createSignal(initial);
  const [fresh, setFresh] = createSignal<NewCommentThread | null>(null);
  let last = 0;
  const changeThread = (id: string, change: (thread: CommentThread) => CommentThread) =>
    setThreads((all) => update(all, id, change));
  const say = (threadId: string, comment: Omit<ThreadComment, "id">) => {
    const next = { id: `new-${(last += 1)}`, ...comment };
    const about = fresh();
    setThreads((all) =>
      all.some(({ id }) => id === threadId)
        ? update(all, threadId, (thread) => ({ ...thread, comments: [...thread.comments, next] }))
        : [...all, { ...about, id: threadId, comments: [next] }],
    );
    if (about?.id === threadId) setFresh(null);
    return next.id;
  };
  return {
    threads,
    fresh,
    setFresh,
    changeThread,
    say,
    handlers: {
      onAdd: ({ threadId, body }) => {
        say(threadId, { author: "Sam Reyes", time: "Now", body, mine: true });
      },
      onEdit: ({ threadId, id, body }) => {
        changeThread(threadId, (thread) => ({
          ...thread,
          comments: thread.comments.map((comment) =>
            comment.id === id ? { ...comment, body, edited: true } : comment,
          ),
        }));
      },
      onDelete: ({ threadId, id }) => {
        setThreads((all) =>
          update(all, threadId, (thread) => ({
            ...thread,
            comments: thread.comments.filter((comment) => comment.id !== id),
          })).filter(({ comments }) => comments.length > 0),
        );
      },
      onReact: ({ threadId, id, emoji, reacted }) => {
        changeThread(threadId, (thread) => ({
          ...thread,
          comments: thread.comments.map((comment) => {
            if (comment.id !== id) return comment;
            const others = comment.reactions ?? [];
            const given = others.find((reaction) => reaction.emoji === emoji) ?? { emoji, by: [] };
            const next = { ...given, mine: reacted };
            return {
              ...comment,
              reactions: [
                ...others.filter((reaction) => reaction.emoji !== emoji),
                ...(reacted || next.by.length > 0 ? [next] : []),
              ],
            };
          }),
        }));
      },
      onResolve: (id) => changeThread(id, (thread) => ({ ...thread, resolved: true })),
      onReopen: (id) => changeThread(id, (thread) => ({ ...thread, resolved: false })),
      onCurrentChange: (id) => {
        if (id) changeThread(id, (thread) => ({ ...thread, unread: false }));
      },
      onDiscard: () => setFresh(null),
    } satisfies Partial<CommentsProps>,
  };
};

const panel = { "inline-size": "calc(100vw - 2rem)", "max-inline-size": "22rem" };

const meta = {
  title: "Components/Data display/Comments",
  component: Comments,
  parameters: { spec },
  args: { threads: commentThreads, defaultCurrent: "late" },
  render: (args) => {
    const { threads, handlers } = createThreads(args.threads);
    return (
      <div style={panel}>
        <Comments {...args} {...handlers} threads={threads()} mentions={people} />
      </div>
    );
  },
} satisfies Meta<typeof Comments>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const figures = [
  { id: "unpaid", label: "Unpaid", value: "$9,600" },
  { id: "late", label: "Late", value: "$5,400" },
  { id: "paid", label: "Paid this month", value: "$8,120" },
];

const renaming: StagedChange = {
  id: "rename",
  target: "invoices",
  key: "new",
  label: "Button",
  before: "New invoice",
  after: "Create invoice",
  by: { kind: "agent", id: "agent" },
  at: 0,
  status: "open",
  applied: false,
  covered: false,
  saving: false,
};

const screenThreads: CommentThread[] = [
  {
    id: "new",
    about: "New invoice button",
    note: "Change to review",
    comments: [
      {
        id: "ask",
        author: "Ben Ito",
        time: "10:31",
        body: "[@Design agent](mention:agent) our other screens all say Create. Can you match them?",
      },
      {
        id: "offer",
        author: "Design agent",
        agent: true,
        time: "10:32",
        body: "Here is the label the other screens use.",
      },
    ],
  },
  commentThreads[0]!,
];

const mark = "2px solid var(--culmen-color-warning-border)";

function InvoicesScreen(props: { current: string }) {
  const store = createThreads(screenThreads);
  const [current, setCurrent] = createSignal<string | null>(untrack(() => props.current));
  const [change, setChange] = createSignal(renaming);
  let screen!: HTMLElement;
  const places = createElementPlaces(
    () => screen,
    (id) => screen.querySelector(`[data-about="${id}"]`),
  );
  const settle = (status: "kept" | "undone") => {
    setChange((last) => ({ ...last, status, applied: status === "kept" }));
    store.changeThread("new", (thread) => ({ ...thread, note: "" }));
  };
  const label = () => String(change().status === "kept" ? change().after : change().before);
  const look = (id: string) => ({
    outline: current() === id || store.fresh()?.id === id ? mark : undefined,
    "outline-offset": "0.25rem",
  });
  const comment = (id: string, about: string) => {
    if (store.threads().some((thread) => thread.id === id)) setCurrent(id);
    else store.setFresh({ id, about });
  };
  return (
    <div
      style={{
        display: "grid",
        "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
        gap: "1.5rem",
        "inline-size": "calc(100vw - 2rem)",
        "max-inline-size": "60rem",
      }}
    >
      <section
        ref={screen}
        aria-label="Invoices"
        style={{ display: "grid", gap: "1.5rem", "align-content": "start" }}
      >
        <div>
          <Button data-about="new" style={look("new")}>
            {label()}
          </Button>
        </div>
        <For each={figures}>
          {({ id, label: name, value }) => (
            <div
              style={{
                display: "flex",
                "justify-content": "space-between",
                "align-items": "center",
              }}
            >
              <div data-about={id} style={look(id)}>
                <Stat label={name} value={value} />
              </div>
              <Button size="sm" variant="ghost" onClick={() => comment(id, `${name} figure`)}>
                Comment on {name}
              </Button>
            </div>
          )}
        </For>
      </section>
      <Comments
        {...store.handlers}
        threads={store.threads()}
        places={places}
        newThread={store.fresh()}
        current={current()}
        onCurrentChange={(id) => {
          setCurrent(id);
          store.handlers.onCurrentChange(id);
        }}
        mentions={people}
      >
        {(shown) => (
          <Show when={shown().id === "offer"}>
            <ChangeReview
              changes={[change()]}
              onKeep={() => settle("kept")}
              onUndo={() => settle("undone")}
            />
          </Show>
        )}
      </Comments>
    </div>
  );
}

export const BesideAScreen: Story = {
  parameters: { screenshot: { width: 900, height: 640 }, phoneHeight: 1100 },
  render: () => <InvoicesScreen current="late" />,
};

export const AgentSuggestsAChange: Story = {
  parameters: { screenshot: { width: 900, height: 720 }, phoneHeight: 1100 },
  render: () => <InvoicesScreen current="new" />,
};

export const WritingANewThread: Story = {
  render: () => {
    const [fresh, setFresh] = createSignal<NewCommentThread | null>(null);
    onSettled(() => {
      const timer = setTimeout(() => setFresh({ id: "paid", about: "Paid this month figure" }));
      return () => clearTimeout(timer);
    });
    return (
      <div style={panel}>
        <Comments
          threads={[]}
          newThread={fresh()}
          onAdd={() => {}}
          onDiscard={() => setFresh(null)}
        />
      </div>
    );
  },
};

export const SavingAndOutdated: Story = {
  args: {
    defaultCurrent: "old",
    threads: [
      {
        id: "old",
        about: "Export button",
        outdated: true,
        typing: ["Design agent"],
        comments: [
          { id: "a", author: "Ben Ito", time: "Yesterday", body: "Who uses this?" },
          { id: "b", author: "Sam Reyes", time: "Now", body: "I do.", mine: true, saving: true },
        ],
      },
    ],
  },
};

export const Resolved: Story = { args: { defaultView: "resolved", defaultCurrent: null } };

export const Empty: Story = { args: { threads: [] } };

export const ReadOnly: Story = {
  render: (args) => (
    <div style={panel}>
      <Comments threads={args.threads} defaultCurrent="late" />
    </div>
  ),
};
