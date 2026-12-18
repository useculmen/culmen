export const planStepStatuses = ["pending", "active", "done", "failed", "skipped"] as const;

export type PlanStepStatus = (typeof planStepStatuses)[number];

export const planStepLabels: Record<PlanStepStatus, string> = {
  pending: "Not started",
  active: "In progress",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
};

export interface PlanStep {
  label: string;
  status: PlanStepStatus;
}
