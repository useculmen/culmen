import "@culmen/css/badge.css";
import "@culmen/css/flow-canvas.css";
import spec from "@culmen/core/specs/flow-canvas";
import { databaseIcon, mailIcon, messageIcon, reasoningIcon, triggerIcon } from "@culmen/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { FlowCanvas } from "./flow-canvas.tsx";
import type { Flow, FlowCanvasKind, FlowNode } from "./types.ts";

const input = { id: "in", label: "In" };
const output = { id: "out", label: "Next" };

const kinds: FlowCanvasKind[] = [
  { id: "trigger", label: "Trigger", icon: triggerIcon, outputs: [{ ...output, most: 1 }] },
  {
    id: "check",
    label: "Check",
    icon: reasoningIcon,
    inputs: [input],
    outputs: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
  },
  { id: "find", label: "Find records", icon: databaseIcon, inputs: [input], outputs: [output] },
  { id: "mail", label: "Send an email", icon: mailIcon, inputs: [input], outputs: [output] },
  { id: "message", label: "Post a message", icon: messageIcon, inputs: [input] },
];

const flow: Flow = {
  nodes: [
    { id: "new", kind: "trigger", label: "New ticket", x: 0, y: 80 },
    { id: "urgent", kind: "check", label: "Is it urgent?", x: 320, y: 80 },
    { id: "team", kind: "message", label: "Tell the team", x: 640, y: 16 },
    { id: "reply", kind: "mail", label: "Send a reply", x: 640, y: 160 },
  ],
  links: [
    { id: "1", from: "new", output: "out", to: "urgent", input: "in" },
    { id: "2", from: "urgent", output: "yes", to: "team", input: "in" },
    { id: "3", from: "urgent", output: "no", to: "reply", input: "in" },
  ],
};

const meta = {
  title: "Components/Data display/FlowCanvas",
  component: FlowCanvas,
  parameters: { spec, layout: "fullscreen", screenshot: { width: 960, height: 480 } },
  args: { "aria-label": "Ticket workflow", kinds, defaultFlow: flow },
  render: (args) => (
    <div style={{ blockSize: "26rem" }}>
      <FlowCanvas {...args} />
    </div>
  ),
} satisfies Meta<typeof FlowCanvas<FlowNode>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

interface RunNode extends FlowNode {
  state: "Done" | "Running" | "Waiting";
}

const states = { new: "Done", urgent: "Running", team: "Waiting", reply: "Waiting" } as const;

const run: Flow<RunNode> = {
  nodes: flow.nodes.map((node) => ({ ...node, state: states[node.id as keyof typeof states] })),
  links: flow.links.map((link) => (link.id === "1" ? { ...link, label: "12 today" } : link)),
};

const tones = { Done: "success", Running: "accent", Waiting: "neutral" } as const;

export const ShowsARun: Story = {
  render: () => (
    <div style={{ blockSize: "26rem" }}>
      <FlowCanvas aria-label="Ticket workflow, last run" kinds={kinds} defaultFlow={run} readOnly>
        {(node) => <Badge variant={tones[node.state]}>{node.state}</Badge>}
      </FlowCanvas>
    </div>
  ),
};

export const StartsEmpty: Story = { args: { defaultFlow: { nodes: [], links: [] } } };
