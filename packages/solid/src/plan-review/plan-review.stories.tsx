import "@culmen/css/plan-review.css";
import spec from "@culmen/core/specs/plan-review";
import type { PlanAnswer, PlanComment, PlanReviewStatus, PlanVersion } from "@culmen/core";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { PlanReview, type NewPlanComment, type PlanReviewProps } from "./plan-review.tsx";

const versions: PlanVersion[] = [
  {
    version: 1,
    steps: [
      { id: "backup", label: "Back up the orders table" },
      { id: "column", label: "Add the region column" },
      { id: "fill", label: "Fill it for 2 million rows" },
      { id: "index", label: "Build the index" },
      { id: "mail", label: "Tell the team by email" },
    ],
  },
  {
    version: 2,
    steps: [
      { id: "index", label: "Build the index" },
      { id: "backup", label: "Back up the orders table" },
      { id: "column", label: "Add the region column" },
      { id: "fill", label: "Fill it for 2 million rows, in batches of 5,000" },
      { id: "check", label: "Compare the row counts" },
    ],
  },
];

const third: PlanVersion = {
  version: 3,
  steps: [
    ...versions[1]!.steps.slice(1),
    { id: "alert", label: "Alert the team when a batch fails" },
  ],
};

const comments: PlanComment[] = [
  {
    id: "night",
    stepId: "fill",
    author: "Maya",
    time: "10:24",
    body: "Can this run at night? Orders come in all day.",
  },
  {
    id: "risk",
    author: "Review agent",
    agent: true,
    time: "10:26",
    body: "Nothing tells the team when a batch fails.",
  },
  {
    id: "email",
    stepId: "mail",
    quote: "Tell the team by email",
    author: "Tom",
    time: "09:50",
    body: "Chat is better.",
    resolved: true,
  },
];

const withData = (args: PlanReviewProps) => {
  const [shown, setShown] = createSignal<readonly PlanComment[]>(args.comments ?? []);
  const settle = (resolved: boolean) => (id: string) =>
    setShown((all) => all.map((item) => (item.id === id ? { ...item, resolved } : item)));
  const add = ({ body, stepId }: NewPlanComment) =>
    setShown((all) => [
      ...all,
      {
        id: `own-${all.length}`,
        author: "You",
        time: "Now",
        body,
        ...(stepId !== undefined && { stepId }),
      },
    ]);
  return (
    <div style={{ "inline-size": "calc(100vw - 2rem)", "max-inline-size": "40rem" }}>
      <PlanReview
        {...args}
        comments={shown()}
        onAdd={add}
        onResolve={settle(true)}
        onReopen={settle(false)}
      />
    </div>
  );
};

const meta = {
  title: "Components/Agents/PlanReview",
  component: PlanReview,
  parameters: { spec },
  args: { title: "Add a region to every order", versions, seen: 1, comments, onAnswer: fn() },
  render: withData,
} satisfies Meta<typeof PlanReview>;

export default meta;

type Story = StoryObj<typeof meta>;

const tall = { parameters: { screenshot: { width: 414, height: 1400 } } };

export const Playground: Story = { ...tall };

export const FirstVersion: Story = {
  args: { versions: versions.slice(0, 1), comments: [] },
};

export const NewerVersion: Story = {
  ...tall,
  args: { versions: [...versions, third], defaultShown: 2 },
};

export const OwnOptions: Story = {
  args: {
    comments: [],
    options: [
      { id: "once", label: "Run this plan", decision: "approve" },
      { id: "always", label: "Run all plans", decision: "approve", lasting: true },
      { id: "edit", label: "Ask for changes", decision: "revise" },
      { id: "no", label: "Do not run it", decision: "deny" },
    ],
  },
};

export const Sending: Story = { ...tall, args: { status: "sending" } };

export const Answered: Story = { ...tall, args: { status: "answered", decision: "approve" } };

export const Withdrawn: Story = { ...tall, args: { status: "withdrawn" } };

export const Expired: Story = { ...tall, args: { status: "expired" } };

export const LongText: Story = {
  args: {
    title: "Replace the retry loop in resumable-multipart-upload-controller.ts",
    versions: [
      {
        version: 1,
        steps: [
          { id: "a", label: `Delete packages/upload/src/${"resumable-".repeat(8)}controller.ts` },
        ],
      },
    ],
    comments: [],
    options: [
      {
        id: "always",
        label: "Run this plan and every later plan for the upload service",
        decision: "approve",
        lasting: true,
      },
    ],
  },
};

const AskAndAnswer = () => {
  const [plans, setPlans] = createSignal<readonly PlanVersion[]>(versions.slice(0, 1));
  const [status, setStatus] = createSignal<PlanReviewStatus>("open");
  const [answer, setAnswer] = createSignal<PlanAnswer>();
  const [notes, setNotes] = createSignal<readonly PlanComment[]>([]);
  const next = () => {
    setPlans((all) => [...versions, third].slice(0, all.length + 1));
    setStatus("open");
  };
  const settle = (resolved: boolean) => (id: string) =>
    setNotes((all) => all.map((item) => (item.id === id ? { ...item, resolved } : item)));
  return (
    <div
      style={{
        display: "grid",
        gap: "1rem",
        "justify-items": "start",
        "inline-size": "calc(100vw - 2rem)",
        "max-inline-size": "40rem",
      }}
    >
      <Button variant="outline" size="sm" onClick={next}>
        Let the agent change its plan
      </Button>
      <PlanReview
        style={{ "inline-size": "100%", "box-sizing": "border-box" }}
        title="Add a region to every order"
        versions={plans()}
        status={status()}
        comments={notes()}
        {...(answer() && { decision: answer()!.decision })}
        onAnswer={(given) => {
          setAnswer(given);
          setStatus("answered");
        }}
        onAdd={({ body, stepId }) =>
          setNotes((all) => [
            ...all,
            {
              id: String(all.length),
              author: "You",
              body,
              ...(stepId !== undefined && { stepId }),
            },
          ])
        }
        onResolve={settle(true)}
        onReopen={settle(false)}
      />
    </div>
  );
};

export const AnswerInTurn: Story = { render: () => <AskAndAnswer /> };
