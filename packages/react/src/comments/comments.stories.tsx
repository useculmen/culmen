import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/comments.css";
import "@culmen/css/stat.css";
import spec from "@culmen/core/specs/comments";
import { createElementPlaces, type CommentThread, type NewCommentThread } from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import { commentThreads } from "@culmen/conformance/samples/comments";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useMemo, useState } from "react";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Stat } from "../stat/index.ts";
import { Comments } from "./comments.tsx";
import type { CommentsProps } from "./types.ts";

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

const useThreads = (initial: readonly CommentThread[]) => {
  const [threads, setThreads] = useState(initial);
  const [fresh, setFresh] = useState<NewCommentThread | null>(null);
  const changeThread = (id: string, change: (thread: CommentThread) => CommentThread) =>
    setThreads((all) => update(all, id, change));
  return {
    threads,
    fresh,
    setFresh,
    changeThread,
    handlers: {
      onAdd: ({ threadId, body }) => {
        const comment = {
          id: crypto.randomUUID(),
          author: "Sam Reyes",
          time: "Now",
          body,
          mine: true,
        };
        setThreads((all) =>
          all.some(({ id }) => id === threadId)
            ? update(all, threadId, (thread) => ({
                ...thread,
                comments: [...thread.comments, comment],
              }))
            : [...all, { ...fresh, id: threadId, comments: [comment] }],
        );
        if (fresh?.id === threadId) setFresh(null);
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

const panel = { inlineSize: "calc(100vw - 2rem)", maxInlineSize: "22rem" };

function Conversation(props: CommentsProps) {
  const { threads, handlers } = useThreads(props.threads);
  return (
    <div style={panel}>
      <Comments {...props} {...handlers} threads={threads} mentions={people} />
    </div>
  );
}

const meta = {
  title: "Components/Data display/Comments",
  component: Comments,
  parameters: { spec },
  args: { threads: commentThreads, defaultCurrent: "late" },
  render: (args) => <Conversation {...args} />,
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

function InvoicesScreen({ current: first }: { current: string }) {
  const store = useThreads(screenThreads);
  const [current, setCurrent] = useState<string | null>(first);
  const [change, setChange] = useState(renaming);
  const [screen, setScreen] = useState<HTMLElement | null>(null);
  const places = useMemo(
    () =>
      createElementPlaces(
        () => screen ?? undefined,
        (id) => screen?.querySelector(`[data-about="${id}"]`),
      ),
    [screen],
  );
  const settle = (status: "kept" | "undone") => {
    setChange((last) => ({ ...last, status, applied: status === "kept" }));
    store.changeThread("new", (thread) => ({ ...thread, note: "" }));
  };
  const look = (id: string) => ({
    outline: current === id || store.fresh?.id === id ? mark : undefined,
    outlineOffset: "0.25rem",
  });
  const comment = (id: string, about: string) => {
    if (store.threads.some((thread) => thread.id === id)) setCurrent(id);
    else store.setFresh({ id, about });
  };
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
        gap: "1.5rem",
        inlineSize: "calc(100vw - 2rem)",
        maxInlineSize: "60rem",
      }}
    >
      <section
        ref={setScreen}
        aria-label="Invoices"
        style={{ display: "grid", gap: "1.5rem", alignContent: "start" }}
      >
        <div>
          <Button data-about="new" style={look("new")}>
            {String(change.status === "kept" ? change.after : change.before)}
          </Button>
        </div>
        {figures.map(({ id, label, value }) => (
          <div
            key={id}
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
          >
            <div data-about={id} style={look(id)}>
              <Stat label={label} value={value} />
            </div>
            <Button size="sm" variant="ghost" onClick={() => comment(id, `${label} figure`)}>
              Comment on {label}
            </Button>
          </div>
        ))}
      </section>
      <Comments
        {...store.handlers}
        threads={store.threads}
        places={places}
        newThread={store.fresh}
        current={current}
        onCurrentChange={(id) => {
          setCurrent(id);
          store.handlers.onCurrentChange(id);
        }}
        mentions={people}
      >
        {({ id }) =>
          id === "offer" && (
            <ChangeReview
              changes={[change]}
              onKeep={() => settle("kept")}
              onUndo={() => settle("undone")}
            />
          )
        }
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

function NewThread() {
  const [fresh, setFresh] = useState<NewCommentThread | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setFresh({ id: "paid", about: "Paid this month figure" }));
    return () => clearTimeout(timer);
  }, []);
  return (
    <div style={panel}>
      <Comments threads={[]} newThread={fresh} onAdd={() => {}} onDiscard={() => setFresh(null)} />
    </div>
  );
}

export const WritingANewThread: Story = { render: () => <NewThread /> };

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
