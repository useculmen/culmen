import type { MessageGroup } from "../translate.ts";

export const stepperMessages = {
  "stepper.label": "Progress",
  "stepper.completed": "Completed",
  "stepper.invalid": "Needs attention",
} as const satisfies MessageGroup;
