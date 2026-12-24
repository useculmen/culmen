"use client";

import "@culmen/css/agent-presence.css";
import "@culmen/css/text-field.css";
import type { AgentPosition } from "@culmen/core/engines/bridge";
import { useEffect, useRef, useState } from "react";
import { TextField } from "../text-field/index.ts";
import { AgentPresence } from "./index.ts";

export function Example() {
  const [agents, setAgents] = useState<readonly AgentPosition[]>([]);
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setAgents([
      {
        agent: { kind: "agent", id: "planner", name: "Planner" },
        element: field.current!.querySelector("input")!,
        status: "running",
      },
    ]);
  }, []);
  return (
    <div ref={field}>
      <TextField label="Project name" defaultValue="Atlas" />
      <AgentPresence agents={agents} />
    </div>
  );
}
