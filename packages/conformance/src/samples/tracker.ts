import type { Scope } from "@culmen/core";
import type { HistoryActor, HistoryEntry } from "@culmen/core/engines/history";
import type { FilterField, GridFilter } from "@culmen/core/filter";
import type { IconName } from "@culmen/icons";

export const statuses = ["In progress", "Todo", "Backlog", "Done"] as const;
export const priorities = ["Urgent", "High", "Medium", "Low"] as const;
export const people = ["Ada Okafor", "Grace Lin", "Omar Haddad", "Lena Fischer"] as const;

export const filterFields: FilterField[] = [
  { key: "priority", label: "Priority", options: [...priorities] },
  { key: "assignee", label: "Assignee", options: [...people] },
];

export interface Issue {
  id: string;
  title: string;
  status: (typeof statuses)[number];
  priority: (typeof priorities)[number];
  assignee: (typeof people)[number];
  summary: string;
}

export const firstIssues: Issue[] = [
  {
    id: "CUL-142",
    title: "Uploads retry forever after a 500",
    status: "In progress",
    priority: "Urgent",
    assignee: "Ada Okafor",
    summary:
      "A failed upload is retried with no limit and no delay. Stop after three attempts, wait longer before each one, and show the error when the last attempt fails.",
  },
  {
    id: "CUL-139",
    title: "Date range picker ignores the minimum stay",
    status: "In progress",
    priority: "High",
    assignee: "Grace Lin",
    summary: "A range shorter than the minimum can still be picked with the keyboard.",
  },
  {
    id: "CUL-137",
    title: "Add retry settings to the workspace page",
    status: "Todo",
    priority: "Medium",
    assignee: "Omar Haddad",
    summary: "Admins need to set how many times a failed upload is retried.",
  },
  {
    id: "CUL-131",
    title: "Sidebar loses focus when it collapses",
    status: "Todo",
    priority: "High",
    assignee: "Lena Fischer",
    summary: "Focus moves to the page body when the sidebar collapses to icons.",
  },
  {
    id: "CUL-128",
    title: "Export the audit log as CSV",
    status: "Backlog",
    priority: "Low",
    assignee: "Omar Haddad",
    summary: "Compliance asked for a monthly export of every admin action.",
  },
  {
    id: "CUL-120",
    title: "Announce toast messages to screen readers",
    status: "Done",
    priority: "Medium",
    assignee: "Ada Okafor",
    summary: "Toasts are now announced politely, and errors assertively.",
  },
];

export const meridianIssues: Issue[] = [
  {
    id: "MER-24",
    title: "Map tiles load twice on a slow connection",
    status: "In progress",
    priority: "High",
    assignee: "Lena Fischer",
    summary: "The second request starts before the first one ends. Reuse the first.",
  },
  {
    id: "MER-21",
    title: "Remember the last route",
    status: "Todo",
    priority: "Medium",
    assignee: "Grace Lin",
    summary: "Drivers plan the same route each morning and enter it again.",
  },
];

export const projects: readonly Scope[] = [
  { value: "CUL", label: "Culmen", description: "Design system" },
  { value: "MER", label: "Meridian", description: "Maps and routes" },
];

export const fields = {
  status: { label: "Status", options: statuses, key: "s" },
  priority: { label: "Priority", options: priorities, key: "p" },
  assignee: { label: "Assignee", options: people, key: "a" },
} as const;

export type Field = keyof typeof fields;

export const fieldNames = Object.keys(fields) as Field[];

export const historyFields = fieldNames.map((name) => ({
  name,
  label: fields[name].label,
  type: "text" as const,
}));

const lead: HistoryActor = { kind: "person", id: "lena", name: "Lena Fischer" };

export const issueHistory = ({ status, priority, assignee }: Issue): HistoryEntry[] => [
  {
    id: "planned",
    time: "2026-03-09T09:10Z",
    by: lead,
    changes: [
      { field: "assignee", after: assignee },
      { field: "priority", after: priority },
    ],
  },
  {
    id: "moved",
    time: "2026-03-10T14:35Z",
    by: { kind: "person", id: assignee, name: assignee },
    changes: [{ field: "status", before: status === "Backlog" ? null : "Backlog", after: status }],
  },
];

export const entryByYou = (entry: Partial<HistoryEntry>): HistoryEntry => ({
  id: crypto.randomUUID(),
  time: new Date().toISOString(),
  by: { kind: "person", id: "you", name: "You" },
  ...entry,
});

export const stages = [
  "Backlog",
  "Todo",
  "In progress",
  "Done",
] as const satisfies Issue["status"][];

export const views = [
  { value: "active", label: "Active", icon: "circle-dot", statuses: ["In progress", "Todo"] },
  { value: "backlog", label: "Backlog", icon: "circle-dashed", statuses: ["Backlog"] },
  { value: "all", label: "All issues", icon: "list", statuses: [...statuses] },
] as const;

export type ViewName = (typeof views)[number]["value"];

export type Layout = "list" | "board";

export interface Place {
  view: ViewName;
  layout: Layout;
  issue: string | null;
  query: string;
  filters: readonly GridFilter[];
}

export const statusIcon: Record<Issue["status"], { name: IconName; color: string }> = {
  "In progress": { name: "circle-dot", color: "var(--culmen-color-warning-text)" },
  Todo: { name: "circle", color: "var(--culmen-color-fg-muted)" },
  Backlog: { name: "circle-dashed", color: "var(--culmen-color-fg-muted)" },
  Done: { name: "success", color: "var(--culmen-color-success-text)" },
};

export const priorityVariant = {
  Urgent: "danger",
  High: "warning",
  Medium: "accent",
  Low: "neutral",
} as const;

export const fieldLabel = (issue: Issue, field: Field) =>
  `${fields[field].label} of ${issue.id}: ${issue[field]}`;

export const groupId = (status: Issue["status"]) => `group-${status.replace(" ", "-")}`;

export const rowId = (id: string) => `issue-${id}`;

export type Load = "ready" | "loading" | "failed";

export const thousandIssues: Issue[] = Array.from({ length: 1000 }, (_, index) => {
  const from = firstIssues[index % firstIssues.length]!;
  return {
    ...from,
    id: `CUL-${2000 - index}`,
    status: statuses[index % statuses.length]!,
    priority: priorities[(index >> 2) % priorities.length]!,
    assignee: people[(index >> 4) % people.length]!,
  };
});
