import { mailIcon, messageIcon, modelIcon, reasoningIcon, triggerIcon } from "@culmen/icons";
import type { Flow, FlowCanvasKind, FlowNode } from "@culmen/solid/flow-canvas";

export interface Step extends FlowNode {
  settings: Readonly<Record<string, string>>;
}

export type Workflow = Flow<Step>;

export interface Setting {
  id: string;
  label: string;
  missing: string;
  options?: readonly string[];
  long?: boolean;
}

export interface StepKind extends FlowCanvasKind {
  settings: readonly Setting[];
}

export const ticketEvents = {
  arrived: "A ticket arrives",
  reopened: "A ticket is reopened",
} as const;

const input = { id: "in", label: "In" };
const output = { id: "out", label: "Next" };

export const kinds: readonly StepKind[] = [
  {
    id: "trigger",
    label: "Trigger",
    icon: triggerIcon,
    outputs: [output],
    settings: [
      {
        id: "event",
        label: "Starts when",
        missing: "Choose what starts the workflow.",
        options: Object.values(ticketEvents),
      },
    ],
  },
  {
    id: "check",
    label: "Check",
    icon: reasoningIcon,
    inputs: [input],
    outputs: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    settings: [{ id: "question", label: "Question", missing: "Write what to check." }],
  },
  {
    id: "write",
    label: "Write a text",
    icon: modelIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      { id: "task", label: "What to write", missing: "Say what the model writes.", long: true },
    ],
  },
  {
    id: "mail",
    label: "Send an email",
    icon: mailIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      {
        id: "to",
        label: "To",
        missing: "Choose who gets the email.",
        options: ["The customer", "The support lead"],
      },
    ],
  },
  {
    id: "message",
    label: "Post a message",
    icon: messageIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      {
        id: "channel",
        label: "Channel",
        missing: "Choose a channel.",
        options: ["Support", "On call", "Everyone"],
      },
    ],
  },
];

export const kindOf = (step: FlowNode) => kinds.find(({ id }) => id === step.kind)!;

export const missingIn = (step: Step) =>
  kindOf(step).settings.filter(({ id }) => !step.settings[id]?.trim());

export const sample: Workflow = {
  nodes: [
    {
      id: "new",
      kind: "trigger",
      label: "New ticket",
      x: 0,
      y: 96,
      settings: { event: ticketEvents.arrived },
    },
    {
      id: "urgent",
      kind: "check",
      label: "Is it urgent?",
      x: 288,
      y: 96,
      settings: { question: "The customer cannot work, or money is at risk" },
    },
    {
      id: "team",
      kind: "message",
      label: "Tell the team",
      x: 576,
      y: 0,
      settings: { channel: "On call" },
    },
    {
      id: "draft",
      kind: "write",
      label: "Write a reply",
      x: 576,
      y: 176,
      settings: { task: "Answer the question in three sentences, in a friendly tone." },
    },
    {
      id: "reply",
      kind: "mail",
      label: "Send the reply",
      x: 864,
      y: 176,
      settings: { to: "The customer" },
    },
  ],
  links: [
    { id: "1", from: "new", output: "out", to: "urgent", input: "in" },
    { id: "2", from: "urgent", output: "yes", to: "team", input: "in" },
    { id: "3", from: "urgent", output: "no", to: "draft", input: "in" },
    { id: "4", from: "draft", output: "out", to: "reply", input: "in" },
  ],
};
