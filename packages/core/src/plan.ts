import {
  circleDashedIcon,
  circleIcon,
  errorIcon,
  loadingIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import { planMessages as messages } from "./messages/plan.ts";

export const planStepStatuses = ["pending", "running", "done", "failed", "skipped"] as const;

export type PlanStepStatus = (typeof planStepStatuses)[number];

export const planStepLabels: Record<PlanStepStatus, string> = {
  pending: messages["plan.pending"],
  running: messages["plan.running"],
  done: messages["plan.done"],
  failed: messages["plan.failed"],
  skipped: messages["plan.skipped"],
};

export const planStepIcons = {
  pending: circleIcon,
  running: loadingIcon,
  done: successIcon,
  failed: errorIcon,
  skipped: circleDashedIcon,
} as const satisfies Record<PlanStepStatus, IconDrawing>;

export interface PlanStep {
  label: string;
  status: PlanStepStatus;
}
