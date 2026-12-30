import { dateOfDay, planTasks, type TaskChange } from "@culmen/core/engines/time";
import { calendar } from "./days.ts";
import type { Task } from "./task.ts";

export interface MoveRequest {
  task: string;
  start?: string;
  end?: string;
  owner?: string;
  waitsFor?: readonly string[];
}

export type MoveResult =
  | { status: "moved"; tasks: readonly Task[]; changes: readonly TaskChange[] }
  | { status: "blocked"; by: readonly string[] };

export const moveTask = (
  tasks: readonly Task[],
  { task: id, start, end, owner, waitsFor }: MoveRequest,
): MoveResult | undefined => {
  const task = tasks.find((entry) => entry.id === id);
  if (!task) return undefined;
  const isChanged = (owner ?? task.owner) !== task.owner || waitsFor !== undefined;
  const changed = tasks.map((entry) =>
    entry.id === id
      ? { ...entry, owner: owner ?? entry.owner, waitsFor: waitsFor ?? entry.waitsFor }
      : entry,
  );
  const plan = planTasks(changed, calendar);
  const { startsBeforeEndOf, milestone } = plan.row(id)!;
  const free =
    waitsFor &&
    startsBeforeEndOf.length > 0 &&
    Math.max(...startsBeforeEndOf.map((first) => plan.row(first)!.span!.end));
  const first = free ? dateOfDay(milestone ? free - 1 : free) : start;
  const result = plan.move({
    task: id,
    ...(first !== undefined && { start: first }),
    ...(end !== undefined && { end }),
  });
  if (result?.status === "blocked") return result;
  if (result) return { status: "moved", tasks: result.tasks, changes: result.move.changes };
  return isChanged ? { status: "moved", tasks: changed, changes: [] } : undefined;
};
