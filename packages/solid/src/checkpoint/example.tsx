import "@culmen/css/checkpoint.css";
import { createSignal } from "solid-js";
import { Checkpoint } from "./checkpoint.tsx";

export function Example() {
  const [restored, setRestored] = createSignal(false);
  return (
    <Checkpoint
      label={restored() ? "Restored" : "Before the refactor"}
      time="2 minutes ago"
      onRestore={() => setRestored(true)}
    />
  );
}
