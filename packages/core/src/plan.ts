import {
  circleDashedIcon,
  circleIcon,
  errorIcon,
  loadingIcon,
  pendingIcon,
  stopIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import { planMessages as messages } from "./messages/plan.ts";

export const planStepStatuses = [
  "pending",
  "running",
  "waiting",
  "done",
  "failed",
  "skipped",
  "canceled",
] as const;

export type PlanStepStatus = (typeof planStepStatuses)[number];

export const planStepLabels: Record<PlanStepStatus, string> = {
  pending: messages["plan.pending"],
  running: messages["plan.running"],
  waiting: messages["plan.waiting"],
  done: messages["plan.done"],
  failed: messages["plan.failed"],
  skipped: messages["plan.skipped"],
  canceled: messages["plan.canceled"],
};

export const planStepIcons = {
  pending: circleIcon,
  running: loadingIcon,
  waiting: pendingIcon,
  done: successIcon,
  failed: errorIcon,
  skipped: circleDashedIcon,
  canceled: stopIcon,
} as const satisfies Record<PlanStepStatus, IconDrawing>;

export const isCurrentStep = (status: PlanStepStatus) =>
  status === "running" || status === "waiting";

export interface PlanStep {
  label: string;
  status: PlanStepStatus;
}
