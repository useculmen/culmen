import "@culmen/css/toggle.css";
import { createSignal } from "solid-js";
import { Toggle } from "./toggle.tsx";

export function Example() {
  const [bold, setBold] = createSignal(false);
  return (
    <Toggle pressed={bold()} onPressedChange={setBold}>
      Bold
    </Toggle>
  );
}
