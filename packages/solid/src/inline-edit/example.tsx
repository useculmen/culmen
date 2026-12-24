import "@culmen/css/inline-edit.css";
import { createSignal } from "solid-js";
import { InlineEdit } from "./inline-edit.tsx";

export function Example() {
  const [name, setName] = createSignal("Apollo launch plan");
  return <InlineEdit label="project name" value={name()} onValueChange={setName} required />;
}
