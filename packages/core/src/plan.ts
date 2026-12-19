import { messages } from "./messages.ts";

export const planStepStatuses = ["pending", "active", "done", "failed", "skipped"] as const;

export type PlanStepStatus = (typeof planStepStatuses)[number];

export const planStepLabels: Record<PlanStepStatus, string> = {
  pending: messages["plan.pending"],
  active: messages["plan.active"],
  done: messages["plan.done"],
  failed: messages["plan.failed"],
  skipped: messages["plan.skipped"],
};

export interface PlanStep {
  label: string;
  status: PlanStepStatus;
}
