import "@culmen/css/button.css";
import "@culmen/css/change-review.css";
import "@culmen/css/comment-layer.css";
import "@culmen/css/comments.css";
import "@culmen/css/stat.css";
import "@culmen/css/table.css";
import {
  screenFigures,
  screenInvoices,
  screenThreads,
} from "@culmen/conformance/samples/comment-layer";
import {
  commentTarget,
  createCommentPlaces,
  type CommentThread,
  type NewCommentThread,
} from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import spec from "@culmen/core/specs/comment-layer";
import { commentIcon } from "@culmen/icons";
import { createSignal, For, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Comments } from "../comments/comments.tsx";
import { Stat } from "../stat/stat.tsx";
import { Table } from "../table/table.tsx";
import { CommentLayer } from "./comment-layer.tsx";

const people = [
  { value: "maya", label: "Maya Chen" },
  { value: "ben", label: "Ben Ito" },
  { value: "agent", label: "Design agent", description: "Answers and suggests changes" },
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

function Invoices(props: { action: string }) {
  return (
    <div style={{ display: "grid", gap: "1.5rem", padding: "1rem 0.5rem" }}>
      <div>
        <Button {...commentTarget("new", "New invoice button")}>{props.action}</Button>
      </div>
      <div
        {...commentTarget("figures", "Key figures")}
        style={{ display: "flex", "flex-wrap": "wrap", gap: "1.5rem", padding: "0.5rem" }}
      >
        <For each={screenFigures}>
          {({ id, label, value }) => (
            <Stat {...commentTarget(id, `${label} figure`)} label={label} value={value} />
          )}
        </For>
      </div>
      <Table.Root aria-label="Invoices">
        <Table.Head>
          <Table.Row>
            <Table.Header>Invoice</Table.Header>
            <Table.Header>Customer</Table.Header>
            <Table.Header align="end">Total</Table.Header>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For each={screenInvoices}>
            {({ id, customer, total }) => (
              <Table.Row {...commentTarget(id, `Invoice ${id}`)}>
                <Table.Cell>{id}</Table.Cell>
                <Table.Cell>{customer}</Table.Cell>
                <Table.Cell align="end">{total}</Table.Cell>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
    </div>
  );
}

const meta = {
  title: "Components/Data display/CommentLayer",
  component: CommentLayer,
  parameters: { spec },
  args: { threads: screenThreads, defaultCurrent: "stand-out", children: undefined },
  render: (args) => (
    <div style={{ "inline-size": "calc(100vw - 2rem)", "max-inline-size": "36rem" }}>
      <CommentLayer {...args}>
        <Invoices action="New invoice" />
      </CommentLayer>
    </div>
  ),
} satisfies Meta<typeof CommentLayer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Picking: Story = { args: { defaultPicking: true } };

function Screen(props: { current: string }) {
  const [threads, setThreads] = createSignal(screenThreads);
  const [newThread, setNewThread] = createSignal<NewCommentThread | null>(null);
  const [current, setCurrent] = createSignal<string | null>(untrack(() => props.current));
  const [picking, setPicking] = createSignal(false);
  const [change, setChange] = createSignal(renaming);
  let layer!: HTMLDivElement;
  let last = 0;
  const places = createCommentPlaces(() => layer);
  const update = (id: string, next: (thread: CommentThread) => CommentThread) =>
    setThreads((all) => all.map((thread) => (thread.id === id ? next(thread) : thread)));
  const open = (id: string | null) => {
    setCurrent(id);
    if (id !== null) update(id, (thread) => ({ ...thread, unread: false }));
  };
  const add = (threadId: string, body: string) => {
    const comment = {
      id: `comment-${(last += 1)}`,
      author: "Sam Reyes",
      time: "Now",
      mine: true,
      body,
    };
    const started = newThread();
    if (started?.id === threadId) {
      setThreads((all) => [...all, { ...started, comments: [comment] }]);
      setNewThread(null);
    } else update(threadId, (thread) => ({ ...thread, comments: [...thread.comments, comment] }));
  };
  const settle = (status: "kept" | "undone") => {
    setChange((before) => ({ ...before, status, applied: status === "kept" }));
    update("rename", (thread) => ({ ...thread, note: "" }));
  };
  return (
    <div
      style={{
        display: "grid",
        gap: "1rem",
        "inline-size": "calc(100vw - 2rem)",
        "max-inline-size": "60rem",
      }}
    >
      <div>
        <Button variant="outline" startIcon={commentIcon} onClick={() => setPicking(!picking())}>
          {picking() ? "Stop commenting" : "Comment"}
        </Button>
      </div>
      <div
        style={{
          display: "grid",
          "grid-template-columns": "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))",
          "align-items": "start",
          gap: "1.5rem",
        }}
      >
        <CommentLayer
          ref={(element: HTMLDivElement) => (layer = element)}
          threads={threads()}
          newThread={newThread()}
          current={current()}
          onCurrentChange={open}
          picking={picking()}
          onPickingChange={setPicking}
          onPick={({ id, label }) =>
            setNewThread({ id: `thread-${(last += 1)}`, target: id, about: label })
          }
        >
          <Invoices
            action={String(change().status === "kept" ? change().after : change().before)}
          />
        </CommentLayer>
        <Comments
          threads={threads()}
          newThread={newThread()}
          places={places}
          current={current()}
          onCurrentChange={open}
          mentions={people}
          onAdd={({ threadId, body }) => add(threadId, body)}
          onDiscard={() => setNewThread(null)}
          onResolve={(id) => update(id, (thread) => ({ ...thread, resolved: true }))}
          onReopen={(id) => update(id, (thread) => ({ ...thread, resolved: false }))}
        >
          {(comment) => (
            <Show when={comment().id === "offer"}>
              <ChangeReview
                changes={[change()]}
                onKeep={() => settle("kept")}
                onUndo={() => settle("undone")}
              />
            </Show>
          )}
        </Comments>
      </div>
    </div>
  );
}

export const BesideComments: Story = {
  parameters: { screenshot: { width: 900, height: 720 }, phoneHeight: 1200 },
  render: () => <Screen current="stand-out" />,
};

export const AgentSuggestsAChange: Story = {
  parameters: { screenshot: { width: 900, height: 720 }, phoneHeight: 1200 },
  render: () => <Screen current="rename" />,
};
