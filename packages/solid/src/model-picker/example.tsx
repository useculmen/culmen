import "@culmen/css/model-picker.css";
import type { Model } from "@culmen/core";
import { createSignal } from "solid-js";
import { ModelPicker } from "./model-picker.tsx";

const models: Model[] = [
  {
    value: "swift",
    label: "Swift 2",
    provider: "North",
    description: "Quick responses to everyday questions",
    abilities: ["Images"],
  },
  { value: "draft", label: "Draft", provider: "Harbor", description: "Writing and editing" },
];

export function Example() {
  const [model, setModel] = createSignal<string | null>("swift");
  return <ModelPicker models={models} value={model()} onValueChange={setModel} />;
}
