import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { readA2uiData } from "@culmen/core/adapters/a2ui";
import type { ViewData } from "@culmen/core/engines/views";
import {
  byDay,
  byLastStep,
  byProblem,
  countOf,
  failures,
  middleTime,
  showPercent,
  showSeconds,
} from "../studio/numbers.ts";
import type { Run } from "../studio/run.ts";

export const sources = {
  "/total": "How many runs there were",
  "/finished": "The share of the runs that finished, as text",
  "/failed": "How many runs failed",
  "/usualTime": "The time that half of the runs stay under, as text",
  "/perDay": "A row for each day: day, done, failed",
  "/endings": "A row for each last step of the runs that finished: step, count",
  "/problems": "A row for each problem that stopped a run: problem, runs",
  "/failures": "A row for each run that failed: ticket, problem",
  "/chosen":
    "A row for each of the newest 10 runs with the status that the person picks at /status, which is done, failed or running: ticket, from",
} as const;

export const sourceNames = Object.keys(sources);

export const sourceData = (
  runs: readonly Run[],
  days: number,
  values: A2uiValue,
): Record<keyof typeof sources, A2uiValue> => {
  const failed = failures(runs).map(({ ticket, problem }) => ({ ticket, problem }));
  const status = readA2uiData(values, "/status");
  return {
    "/total": runs.length,
    "/finished": showPercent(countOf(runs, "done"), runs.length),
    "/failed": failed.length,
    "/usualTime": showSeconds(middleTime(runs)),
    "/perDay": byDay(runs, days),
    "/endings": byLastStep(runs),
    "/problems": byProblem(runs),
    "/failures": failed,
    "/chosen": runs
      .filter((run) => run.status === status)
      .slice(0, 10)
      .map(({ ticket }) => ({ ticket: ticket.subject, from: ticket.from })),
  } satisfies ViewData;
};
