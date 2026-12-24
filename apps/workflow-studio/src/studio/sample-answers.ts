import { byDay, countOf, failures, middleTime, showPercent, showSeconds } from "./numbers.ts";
import type { Run } from "./run.ts";

export const questions = ["Why do runs fail?", "How many runs are there each day?"] as const;

const json = (value: unknown) => `{${JSON.stringify(value)}}`;

const pin = (tile: string) =>
  `<Stack align="start"><Button variant="outline" action={{"event":{"name":"pin","context":{"tile":"${tile}"}}}}>Add to the results</Button></Stack>`;

const whyFailed = (runs: readonly Run[]) => {
  const failed = failures(runs);
  if (failed.length === 0) return "No run failed.";
  const problems = Map.groupBy(failed, ({ problem }) => problem);
  const rows = [...problems].map(([problem, found]) => ({ problem, runs: found.length }));
  return `**${failed.length} of ${runs.length} runs** failed. This is what went wrong:

<Table caption="Problems" columns=${json([
    { key: "problem", header: "Problem" },
    { key: "runs", header: "Runs", align: "end" },
  ])} rows=${json(rows)} />

A check before the email would stop most of them.

${pin("failures")}`;
};

const perDay = (runs: readonly Run[]) => `Here are the runs of the last week.

<Chart aria-label="Runs per day" x="day" xLabel="Day" stacked data=${json(byDay(runs, 7))} series=${json(
  [
    { key: "done", label: "Done" },
    { key: "failed", label: "Failed" },
  ],
)} />

${pin("perDay")}`;

const overview = (
  runs: readonly Run[],
) => `I can only answer from the runs. Of **${runs.length} runs**, ${showPercent(countOf(runs, "done"), runs.length)} finished, and half of them took less than ${showSeconds(middleTime(runs))}.

Ask me why runs fail, or how many there are each day.`;

export const answerTo = (question: string, runs: readonly Run[]) => {
  if (/fail|wrong|problem/i.test(question)) return whyFailed(runs);
  if (/day|many|often/i.test(question)) return perDay(runs);
  return overview(runs);
};
