"use client";

import "@culmen/css/model-picker.css";
import type { Model } from "@culmen/core";
import { useState } from "react";
import { ModelPicker } from "./index.ts";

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
  const [model, setModel] = useState<string | null>("swift");
  return <ModelPicker models={models} value={model} onValueChange={setModel} />;
}
