import "@culmen/css/annotations.css";
import spec from "@culmen/core/specs/annotations";
import type { Annotation, NewAnnotation } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Annotations, type AnnotationsProps } from "./annotations.tsx";

const article = () => (
  <>
    <p style={{ "margin-block-start": 0 }}>
      The migration will add a column to 2 million rows. It runs in batches of 5,000, so other
      queries keep working.
    </p>
    <p>
      If a batch fails, the job stops and leaves the rows it has finished. Running it again carries
      on from there.
    </p>
  </>
);

const comments: Annotation[] = [
  {
    id: "rows",
    author: "Maya",
    time: "10:24",
    body: "Can we do this at night? Orders come in all day.",
    start: 14,
    end: 49,
    quote: "will add a column to 2 million rows",
  },
  {
    id: "fail",
    author: "Review agent",
    agent: true,
    time: "10:26",
    body: "Nothing tells the team when the job stops. An alert here would help.",
    start: 110,
    end: 141,
    quote: "If a batch fails, the job stops",
  },
  {
    id: "all",
    author: "Tom",
    time: "10:31",
    body: "Reads well. Thanks for writing it down.",
  },
  {
    id: "batches",
    author: "Maya",
    time: "09:50",
    body: "How large is a batch?",
    start: 51,
    end: 78,
    quote: "It runs in batches of 5,000",
    resolved: true,
  },
];

const wide = { "inline-size": "calc(100vw - 2rem)", "max-inline-size": "56rem" };

const withData = (args: AnnotationsProps, style: JSX.CSSProperties = wide) => {
  const [shown, setShown] = createSignal(args.items);
  const settle = (resolved: boolean) => (id: string) =>
    setShown((all) => all.map((item) => (item.id === id ? { ...item, resolved } : item)));
  const add = (comment: NewAnnotation) =>
    setShown((all) => [
      ...all,
      { id: `own-${all.length}`, author: "You", time: "Now", ...comment },
    ]);
  return (
    <div style={style}>
      <Annotations
        {...args}
        items={shown()}
        onAdd={add}
        onResolve={settle(true)}
        onReopen={settle(false)}
      />
    </div>
  );
};

const meta = {
  title: "Agentic/Annotations",
  component: Annotations,
  parameters: { spec },
  args: { items: comments, children: null },
  render: (args) => withData({ ...args, children: article() }),
} satisfies Meta<typeof Annotations>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Current: Story = { args: { defaultCurrent: "fail" } };

export const Narrow: Story = {
  render: (args) => withData({ ...args, children: article() }, { "inline-size": "18rem" }),
};

export const Empty: Story = { args: { items: [] } };

export const SavingAndOutdated: Story = {
  args: {
    items: [
      { ...comments[0]!, id: "saving", author: "You", time: "Now", saving: true },
      {
        id: "old",
        author: "Tom",
        time: "Yesterday",
        body: "This number is out of date.",
        start: 14,
        end: 33,
        quote: "will touch 900,000 rows",
        outdated: true,
      },
    ],
  },
};

export const ReadOnly: Story = {
  render: (args) => (
    <div style={wide}>
      <Annotations items={args.items}>{article()}</Annotations>
    </div>
  ),
};

export const LongText: Story = {
  args: {
    items: [
      {
        ...comments[1]!,
        author: "Refactoring agent for the upload service",
        body: `See packages/upload/src/${"resumable-".repeat(8)}controller.ts.\n\nIt retries without a limit.`,
      },
    ],
  },
};
