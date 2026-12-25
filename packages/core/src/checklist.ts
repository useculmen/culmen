import { circleIcon, lockIcon, successIcon } from "@culmen/icons";

export const checklistStatuses = ["pending", "done"] as const;

export type ChecklistStatus = (typeof checklistStatuses)[number];

export interface ChecklistTaskState {
  id: string;
  status: ChecklistStatus;
  optional?: boolean | undefined;
  disabled?: boolean | undefined;
}

export const checklistTaskLook = ({
  status,
  disabled,
}: Pick<ChecklistTaskState, "status" | "disabled">) => {
  if (status === "done") return { icon: successIcon, text: "checklist.done" } as const;
  if (disabled) return { icon: lockIcon, text: "checklist.unavailable" } as const;
  return { icon: circleIcon, text: "checklist.pending" } as const;
};

export const checklistProgress = (tasks: readonly ChecklistTaskState[]) => {
  const required = tasks.filter((task) => !task.optional);
  const total = required.length;
  const done = required.filter((task) => task.status === "done").length;
  return {
    done,
    total,
    isComplete: total > 0 && done === total,
    next: required.find((task) => task.status !== "done" && !task.disabled)?.id,
  };
};
