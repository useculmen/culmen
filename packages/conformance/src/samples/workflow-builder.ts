import type { Flow, FlowKind, FlowNode } from "@culmen/core/engines/canvas";
import {
  databaseIcon,
  mailIcon,
  messageIcon,
  reasoningIcon,
  triggerIcon,
  type IconSource,
} from "@culmen/icons";

export interface Step extends FlowNode {
  settings: Record<string, string>;
}

export interface Setting {
  id: string;
  label: string;
  missing: string;
  options?: readonly string[];
  long?: boolean;
}

interface StepKind extends FlowKind {
  icon: IconSource;
  settings: readonly Setting[];
}

const input = { id: "in", label: "In" };
const output = { id: "out", label: "Next" };

export const kinds: readonly StepKind[] = [
  {
    id: "trigger",
    label: "Trigger",
    icon: triggerIcon,
    outputs: [{ ...output, most: 1 }],
    settings: [
      {
        id: "event",
        label: "Starts when",
        missing: "Choose what starts the workflow.",
        options: ["A ticket arrives", "A ticket is reopened", "Every morning at 9"],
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
    id: "find",
    label: "Find records",
    icon: databaseIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      {
        id: "table",
        label: "Look in",
        missing: "Choose where to look.",
        options: ["Customers", "Orders", "Tickets"],
      },
    ],
  },
  {
    id: "mail",
    label: "Send an email",
    icon: mailIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      { id: "to", label: "To", missing: "Write who gets the email." },
      { id: "body", label: "Message", missing: "Write the message.", long: true },
    ],
  },
  {
    id: "message",
    label: "Post a message",
    icon: messageIcon,
    inputs: [input],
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

export const start: Flow<Step> = {
  nodes: [
    {
      id: "new",
      kind: "trigger",
      label: "New ticket",
      x: 0,
      y: 96,
      settings: { event: "A ticket arrives" },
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
      y: 16,
      settings: { channel: "On call" },
    },
    {
      id: "reply",
      kind: "mail",
      label: "Send a reply",
      x: 576,
      y: 192,
      settings: { to: "The customer" },
    },
  ],
  links: [
    { id: "1", from: "new", output: "out", to: "urgent", input: "in" },
    { id: "2", from: "urgent", output: "yes", to: "team", input: "in" },
    { id: "3", from: "urgent", output: "no", to: "reply", input: "in" },
  ],
};

export const kindOf = (step: Step) => kinds.find(({ id }) => id === step.kind)!;

export const missingIn = (step: Step) =>
  kindOf(step).settings.filter(({ id }) => !step.settings[id]?.trim());

export const stages = ({ nodes, links }: Flow<Step>) => {
  const reached = new Set<string>();
  const found: string[][] = [];
  let stage = nodes.filter(({ kind }) => kind === "trigger").map(({ id }) => id);
  while (stage.length > 0) {
    found.push(stage);
    for (const id of stage) reached.add(id);
    const next = links
      .filter(({ from, output: way }) => stage.includes(from) && way !== "no")
      .map(({ to }) => to);
    stage = [...new Set(next)].filter((id) => !reached.has(id));
  }
  return found;
};

export const stageTime = 900;

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;
