import type { ActivityEntry, PlanStep, SpecProps, ToolCallStatus } from "@culmen/core";
import type approvalSpec from "@culmen/core/specs/approval-request";

type RunStatus = "running" | "waiting" | "paused" | "done" | "failed";

export interface Run {
  id: string;
  task: string;
  repository: string;
  status: RunStatus;
  started: string;
  steps: PlanStep[];
  log: ActivityEntry[];
  approval?: {
    title: string;
    description: string;
    risk?: NonNullable<SpecProps<typeof approvalSpec>["risk"]>;
  };
  turn?: { text: string; streaming: boolean; tool: string; toolStatus: ToolCallStatus };
}

export const runs: Run[] = [
  {
    id: "run-418",
    task: "Fix the upload retry loop",
    repository: "acme/web",
    status: "waiting",
    started: "10:41",
    steps: [
      { label: "Reproduce the failure", status: "done" },
      { label: "Limit the retries", status: "done" },
      { label: "Push the branch", status: "running" },
    ],
    log: [
      { title: "Read the failing test", description: "upload.test.ts", time: "10:41" },
      {
        title: "Fixed the retry loop",
        description: "2 files changed",
        time: "10:43",
        tone: "success",
      },
      { title: "Waiting for approval to push", time: "10:44" },
    ],
    approval: {
      title: "Allow git_push to run?",
      description: "Pushes the branch fix/upload-retry to origin. It changes no other branch.",
    },
  },
  {
    id: "run-417",
    task: "Upgrade the date library",
    repository: "acme/web",
    status: "running",
    started: "10:32",
    steps: [
      { label: "Update the dependency", status: "done" },
      { label: "Fix the type errors", status: "running" },
      { label: "Run the tests", status: "pending" },
    ],
    log: [
      { title: "Updated the dependency", time: "10:33" },
      { title: "Fixing 14 type errors", description: "6 files left", time: "10:39" },
    ],
  },
  {
    id: "run-416",
    task: "Rotate the staging keys",
    repository: "acme/infra",
    status: "waiting",
    started: "10:20",
    steps: [
      { label: "Create the new keys", status: "done" },
      { label: "Delete the old keys", status: "running" },
    ],
    log: [
      { title: "Created two keys", time: "10:21", tone: "success" },
      { title: "Waiting for approval to delete", time: "10:22" },
    ],
    approval: {
      title: "Allow delete_keys to run?",
      description: "Deletes the two old staging keys. Services that still use them lose access.",
      risk: "high",
    },
  },
  {
    id: "run-415",
    task: "Write release notes for 2.4",
    repository: "acme/docs",
    status: "done",
    started: "09:58",
    steps: [
      { label: "Read the merged changes", status: "done" },
      { label: "Draft the notes", status: "done" },
    ],
    log: [{ title: "Opened a pull request", description: "docs: 2.4 notes", time: "10:06" }],
  },
  {
    id: "run-412",
    task: "Migrate the billing tables",
    repository: "acme/api",
    status: "failed",
    started: "09:20",
    steps: [
      { label: "Write the migration", status: "done" },
      { label: "Run it on staging", status: "failed" },
    ],
    log: [
      { title: "Migration failed on staging", description: "A column is missing", tone: "danger" },
    ],
  },
];

export const minuteStart: Run[] = [
  {
    id: "run-420",
    task: "Move invoices to the new table",
    repository: "acme/api",
    status: "running",
    started: "10:50",
    steps: [
      { label: "Copy the rows", status: "done" },
      { label: "Compare the totals", status: "running" },
      { label: "Drop the old table", status: "pending" },
    ],
    log: [{ title: "Copied the rows", description: "48,210 invoices", time: "10:52" }],
    turn: { text: "", streaming: true, tool: "compare_totals", toolStatus: "running" },
  },
  {
    id: "run-421",
    task: "Update the price list",
    repository: "acme/web",
    status: "running",
    started: "10:51",
    steps: [{ label: "Read the new prices", status: "running" }],
    log: [{ title: "Reading the new prices", time: "10:51" }],
  },
];

export const minuteResponse =
  "The totals match for every month. I compared the 48,210 invoices in the new table with the old one, month by month and customer by customer. Three invoices from March had a different rounding, so I read them again from the payment records and corrected the cents. The currency, the due date and the customer are the same on every row. No invoice is missing, and none is there twice. The old table is still in place, and nothing reads from it since this morning. The next step is to drop it, which frees about two gigabytes. A backup from last night holds the same rows, so they can be put back within an hour if you find a problem later. I need your answer before I go on, because dropping the table stops every report that still uses it.";

export const minutePieces = minuteResponse.match(/\S+\s*/g)!;

export const minuteLog: ActivityEntry[] = [
  { title: "Compared January to March", description: "3 differences", time: "10:53" },
  { title: "Read the payment records", description: "3 invoices", time: "10:53" },
  { title: "Corrected the cents", description: "3 invoices", time: "10:54", tone: "success" },
  { title: "Compared April to December", description: "No differences", time: "10:54" },
];

export const log = (run: Run, ...added: ActivityEntry[]) => [...run.log, ...added];

export const filters = [
  { value: "all", label: "All", statuses: ["running", "waiting", "paused", "done", "failed"] },
  { value: "active", label: "Active", statuses: ["running", "waiting", "paused"] },
  { value: "attention", label: "Needs you", statuses: ["waiting", "failed"] },
] as const;

export type Filter = (typeof filters)[number]["value"];

export interface Place {
  filter: Filter;
  run: string | null;
}

export const home: Place = { filter: "all", run: null };

export const rowId = (id: string) => `run-row-${id}`;

export type Load = "ready" | "loading" | "failed";
