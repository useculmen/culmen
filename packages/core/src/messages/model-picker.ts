import type { MessageGroup } from "../translate.ts";

export const modelPickerMessages = {
  "modelPicker.label": "Model",
  "modelPicker.choose": "Choose a model",
  "modelPicker.named": "{label}: {models}",
  "modelPicker.count": "{count} models",
  "modelPicker.search": "Search models",
  "modelPicker.empty": "No model matches",
} as const satisfies MessageGroup;
