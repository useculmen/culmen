"use client";

import "@culmen/css/flow-canvas.css";
import { messageIcon, triggerIcon } from "@culmen/icons";
import { useState } from "react";
import { FlowCanvas } from "./flow-canvas.tsx";
import type { Flow, FlowCanvasKind } from "./types.ts";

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

const saved: Flow = {
  nodes: [
    { id: "new", kind: "trigger", label: "New ticket", x: 0, y: 80 },
    { id: "team", kind: "message", label: "Tell the team", x: 320, y: 80 },
  ],
  links: [{ id: "1", from: "new", output: "out", to: "team", input: "in" }],
};

export function Example() {
  const [flow, setFlow] = useState(saved);
  return (
    <FlowCanvas aria-label="Ticket workflow" kinds={kinds} flow={flow} onFlowChange={setFlow} />
  );
}
