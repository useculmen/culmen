import type { Run } from "./run.ts";

const dayName = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export const countOf = (runs: readonly Run[], status: Run["status"]) =>
  runs.filter((run) => run.status === status).length;

export const middleTime = (runs: readonly Run[]) => {
  const times = runs
    .flatMap(({ startedAt, endedAt }) => (endedAt === undefined ? [] : [endedAt - startedAt]))
    .toSorted((a, b) => a - b);
  return (times[Math.floor(times.length / 2)] ?? 0) / 1000;
};

export const showSeconds = (seconds: number) => `${seconds.toFixed(1)} s`;

export const showPercent = (part: number, whole: number) =>
  whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`;

export const startOfDay = (ago: number) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ago);
  return date.getTime();
};

export const since = (runs: readonly Run[], days: number) => {
  const start = startOfDay(days - 1);
  return runs.filter(({ startedAt }) => startedAt >= start);
};

export const byDay = (runs: readonly Run[], days: number) =>
  Array.from({ length: days }, (_, index) => {
    const start = startOfDay(days - 1 - index);
    const end = startOfDay(days - 2 - index);
    const found = runs.filter(({ startedAt }) => startedAt >= start && startedAt < end);
    return {
      day: dayName.format(start),
      done: countOf(found, "done"),
      failed: countOf(found, "failed"),
    };
  });

export const byLastStep = (runs: readonly Run[]) => {
  const counts = new Map<string, number>();
  for (const { steps, status } of runs) {
    const last = steps.at(-1);
    if (last && status === "done") counts.set(last.label, (counts.get(last.label) ?? 0) + 1);
  }
  return [...counts]
    .map(([step, count]) => ({ step, count }))
    .toSorted((a, b) => a.step.localeCompare(b.step));
};

export const byProblem = (runs: readonly Run[]) =>
  [...Map.groupBy(failures(runs), ({ problem }) => problem)].map(([problem, found]) => ({
    problem,
    runs: found.length,
  }));

export const failures = (runs: readonly Run[]) =>
  runs
    .filter(({ status }) => status === "failed")
    .map(({ id, ticket, steps }) => ({
      id,
      ticket: ticket.subject,
      problem: `${steps.at(-1)?.label}: ${steps.at(-1)?.description}`,
    }));
