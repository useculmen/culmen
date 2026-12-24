import "@culmen/css/flow-canvas.css";
import { messageIcon, triggerIcon } from "@culmen/icons";
import { type Flow, FlowCanvas, type FlowCanvasKind } from "./flow-canvas.tsx";

const kinds: FlowCanvasKind[] = [
  {
    id: "trigger",
    label: "Trigger",
    icon: triggerIcon,
    outputs: [{ id: "out", label: "Next" }],
  },
  {
    id: "message",
    label: "Post a message",
    icon: messageIcon,
    inputs: [{ id: "in", label: "In" }],
  },
];

const flow: Flow = {
  nodes: [
    { id: "new", kind: "trigger", label: "New ticket", x: 0, y: 80 },
    { id: "team", kind: "message", label: "Tell the team", x: 320, y: 80 },
  ],
  links: [{ id: "1", from: "new", output: "out", to: "team", input: "in" }],
};

export function Example() {
  return <FlowCanvas aria-label="Ticket workflow" kinds={kinds} defaultFlow={flow} />;
}
