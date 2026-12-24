import "@culmen/css/agent-presence.css";
import "@culmen/css/text-field.css";
import type { AgentPosition } from "@culmen/core/engines/bridge";
import { createSignal, onSettled } from "solid-js";
import { TextField } from "../text-field/text-field.tsx";
import { AgentPresence } from "./agent-presence.tsx";

export function Example() {
  const [agents, setAgents] = createSignal<readonly AgentPosition[]>([]);
  let field!: HTMLDivElement;
  onSettled(() => {
    setAgents([
      {
        agent: { kind: "agent", id: "planner", name: "Planner" },
        element: field.querySelector("input")!,
        status: "running",
      },
    ]);
  });
  return (
    <div ref={field}>
      <TextField label="Project name" defaultValue="Atlas" />
      <AgentPresence agents={agents()} />
    </div>
  );
}
