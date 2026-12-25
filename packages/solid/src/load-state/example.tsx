import "@culmen/css/empty.css";
import "@culmen/css/load-state.css";
import { createSignal, For } from "solid-js";
import { Empty } from "../empty/empty.tsx";
import { LoadState } from "./load-state.tsx";

export function Example() {
  const [status, setStatus] = createSignal<"running" | "failed" | "done">("done");
  const projects = ["Atlas", "Beacon"];
  return (
    <LoadState
      label="Projects"
      status={status()}
      empty={projects.length === 0}
      emptyState={<Empty title="No projects yet" />}
      onRetry={() => setStatus("done")}
    >
      <ul>
        <For each={projects}>{(name) => <li>{name}</li>}</For>
      </ul>
    </LoadState>
  );
}
