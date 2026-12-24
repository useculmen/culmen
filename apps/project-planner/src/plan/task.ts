import type { GanttTask } from "@culmen/core/engines/time";

export const statuses = ["To do", "Doing", "Done"] as const;

export type Status = (typeof statuses)[number];

export interface Task extends GanttTask {
  start: string;
  owner: string;
  status: Status;
  waitsFor: readonly string[];
}

export const people = [
  { id: "ada", label: "Ada Okafor" },
  { id: "omar", label: "Omar Haddad" },
  { id: "mona", label: "Mona Castillo" },
];

export const nameOf = (id: string) => people.find((person) => person.id === id)?.label ?? id;

export const ownerChoices = people.map(({ id, label }) => ({ value: id, label }));

const progress: Record<Status, number> = { "To do": 0, Doing: 50, Done: 100 };

export const withProgress = (task: Task): Task =>
  task.end === undefined ? task : { ...task, progress: progress[task.status] };

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export const showDates = ({ start, end = start }: { start: string; end?: string }) =>
  day.formatRange(new Date(start), new Date(end));

export const names = new Intl.ListFormat("en-US");
