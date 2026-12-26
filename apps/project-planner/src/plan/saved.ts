import { browserStore } from "@culmen/core";
import { browserStorage } from "@culmen/core/url-state";
import { inWeek } from "./days.ts";
import { statuses, withProgress, type Status, type Task } from "./task.ts";

const key = "project-planner";

const task = (
  id: string,
  label: string,
  start: string,
  end: string | undefined,
  owner: string,
  status: Status,
  waitsFor: readonly string[] = [],
): Task => withProgress({ id, label, start, ...(end && { end }), owner, status, waitsFor });

const samples = (): Task[] => [
  task("talk", "Talk to customers", inWeek(-2, 1), inWeek(-2, 5), "ada", "Done"),
  task("scope", "Agree the scope", inWeek(-1, 1), inWeek(-1, 3), "ada", "Done", ["talk"]),
  task("draw", "Draw the pages", inWeek(-1, 4), inWeek(0, 5), "mona", "Doing", ["scope"]),
  task("copy", "Write the copy", inWeek(0, 1), inWeek(1, 1), "omar", "Doing", ["scope"]),
  task("build", "Build the pages", inWeek(1, 1), inWeek(2, 3), "omar", "To do", ["draw"]),
  task("check", "Check with a screen reader", inWeek(2, 4), inWeek(3, 1), "mona", "To do", [
    "build",
  ]),
  task("launch", "Launch", inWeek(3, 2), undefined, "ada", "To do", ["check", "copy"]),
];

const isTask = (value: Partial<Task> | null) =>
  typeof value === "object" &&
  [value?.id, value?.label, value?.start, value?.owner].every((text) => typeof text === "string") &&
  statuses.includes(value?.status as Status) &&
  Array.isArray(value?.waitsFor);

const store = browserStore<readonly Task[]>(key, {
  fallback: samples,
  accept: (saved) => Array.isArray(saved) && saved.every(isTask),
});

export const readTasks = store.read;

export const saveTasks = store.write;

export const onTasksSaved = (listener: () => void) => browserStorage(key).subscribe(listener);
