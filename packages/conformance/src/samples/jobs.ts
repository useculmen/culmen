import type { Job } from "@culmen/core/engines/jobs";

const minutes = (count: number) => Date.now() - count * 60_000;

const ada = { kind: "person", id: "ada", name: "Ada Lind" } as const;

export const runningJobs: readonly Job[] = [
  {
    id: "import",
    title: "Import customers.csv",
    status: "running",
    done: 340,
    total: 1200,
    unit: "rows",
    startedAt: minutes(1),
    canCancel: true,
  },
  {
    id: "upload",
    title: "Upload product photos",
    description: "You are offline. The upload goes on when you are back.",
    status: "paused",
    done: 48_000_000,
    total: 120_000_000,
    unit: "bytes",
    startedAt: minutes(4),
    canCancel: true,
  },
  {
    id: "index",
    title: "Prepare search",
    status: "running",
    startedAt: minutes(6),
  },
];

export const endedJobs: readonly Job[] = [
  {
    id: "report",
    title: "Build the monthly report",
    status: "failed",
    error: "The server did not answer. Nothing was changed.",
    startedAt: minutes(9),
    endedAt: minutes(5),
    canRetry: true,
  },
  {
    id: "orders",
    title: "Export orders",
    status: "done",
    done: 1284,
    total: 1284,
    unit: "rows",
    by: ada,
    startedAt: minutes(13),
    endedAt: minutes(12),
    result: { label: "orders.csv", href: "/orders.csv", download: "orders.csv" },
  },
  {
    id: "prices",
    title: "Import prices.csv",
    status: "canceled",
    done: 200,
    total: 900,
    unit: "rows",
    startedAt: minutes(50),
    endedAt: minutes(48),
  },
];

export const manyJobs: readonly Job[] = Array.from({ length: 24 }, (_, index) => ({
  id: `export-${index}`,
  title: `Export orders of week ${40 - index}`,
  status: "done",
  done: 180 + index * 7,
  unit: "rows",
  startedAt: minutes(60 * (index + 1) + 2),
  endedAt: minutes(60 * (index + 1)),
  result: { label: `week-${40 - index}.csv`, href: `/week-${40 - index}.csv` },
}));
