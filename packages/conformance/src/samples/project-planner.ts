import type { ActivityTone, Scope } from "@culmen/core";
import type { GanttTask } from "@culmen/core/engines/time";

export const statuses = ["To do", "Doing", "Done"] as const;

export type Status = (typeof statuses)[number];

export const tones: Record<Status, ActivityTone> = {
  "To do": "neutral",
  Doing: "neutral",
  Done: "success",
};
export const badges = { "To do": "neutral", Doing: "accent", Done: "success" } as const;

export const people = ["Ada Okafor", "Omar Haddad", "Mona Castillo"] as const;

export interface PlanTask extends GanttTask {
  status: Status;
  owner: (typeof people)[number];
}

const progressOf = { "To do": 0, Doing: 50, Done: 100 } as const;

export const withStatus = (entry: PlanTask, status: Status): PlanTask => ({
  ...entry,
  status,
  ...(entry.end !== undefined && { progress: progressOf[status] }),
});

const task = (
  id: string,
  label: string,
  start: string,
  end: string | undefined,
  owner: 0 | 1 | 2,
  status: Status,
  waitsFor: string[] = [],
): PlanTask =>
  withStatus(
    {
      id,
      label,
      start: `2027-${start}`,
      ...(end !== undefined && { end: `2027-${end}` }),
      owner: people[owner],
      status,
      waitsFor,
    },
    status,
  );

export const launch: PlanTask[] = [
  task("talk", "Talk to customers", "03-01", "03-05", 0, "Done"),
  task("scope", "Agree the scope", "03-08", "03-10", 0, "Done", ["talk"]),
  task("draw", "Draw the pages", "03-11", "03-19", 2, "Doing", ["scope"]),
  task("copy", "Write the copy", "03-15", "03-22", 1, "Doing", ["scope"]),
  task("build", "Build the pages", "03-22", "04-02", 1, "To do", ["draw"]),
  task("check", "Check with a screen reader", "04-05", "04-07", 2, "To do", ["build"]),
  task("launch", "Launch", "04-08", undefined, 0, "To do", ["check", "copy"]),
];

export const officeMove: PlanTask[] = [
  task("lease", "Sign the lease", "03-02", "03-04", 0, "Done"),
  task("desks", "Order the desks", "03-08", "03-12", 1, "Doing", ["lease"]),
  task("network", "Set up the network", "03-15", "03-19", 2, "To do", ["lease"]),
  task("day", "Moving day", "03-26", undefined, 0, "To do", ["desks", "network"]),
];

export const projects: readonly Scope[] = [
  { value: "website", label: "Website launch", description: "Marketing" },
  { value: "office", label: "Office move", description: "Operations" },
];

export const calendar = { workdays: [1, 2, 3, 4, 5] } as const;
export const now = "2027-03-17T10:00";

export const views = ["List", "Board", "Calendar", "Timeline"] as const;

export type View = (typeof views)[number];

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const datesOf = ({ start, end }: Pick<PlanTask, "start" | "end">) =>
  day.formatRange(new Date(start!), new Date(end ?? start!)).replaceAll("\u2009", " ");
