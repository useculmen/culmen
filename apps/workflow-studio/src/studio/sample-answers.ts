import { newestVersion, viewMarkdown, type SavedView } from "@culmen/core/engines/views";
import { catalog } from "../results/catalog.ts";
import { countOf, failures, middleTime, showPercent, showSeconds } from "./numbers.ts";
import type { Run } from "./run.ts";

export const questions = [
  "Why do runs fail?",
  "How many runs are there each day?",
  "Let me look through the runs by status",
] as const;

const json = (value: unknown) => `{${JSON.stringify(value)}}`;

const at = (path: string) => json({ "@path": path });

const whyFailed = (runs: readonly Run[]) =>
  failures(runs).length === 0
    ? "No run failed."
    : `This is what went wrong, and how often:

<Table caption="Problems" columns=${json([
        { key: "problem", header: "Problem" },
        { key: "runs", header: "Runs", align: "end" },
      ])} rows=${at("/problems")} />

A check before the email would stop most of them.`;

const perDay = `Here are the runs of each day.

<Chart aria-label="Runs per day" kind="bar" x="day" xLabel="Day" stacked data=${at("/perDay")} series=${json(
  [
    { key: "done", label: "Done" },
    { key: "failed", label: "Failed" },
  ],
)} />`;

const byStatus = `Pick a status to see its newest runs.

<Select label="Status" items=${json([
  { value: "done", label: "Done" },
  { value: "failed", label: "Failed" },
  { value: "running", label: "Running" },
])} value=${at("/status")} />

<Table caption="Newest runs" columns=${json([
  { key: "ticket", header: "Ticket" },
  { key: "from", header: "From" },
])} rows=${at("/chosen")} />`;

const overview = (
  runs: readonly Run[],
) => `I can only answer from the runs. Of **${runs.length} runs**, ${showPercent(countOf(runs, "done"), runs.length)} finished, and half of them took less than ${showSeconds(middleTime(runs))}.

Ask me why runs fail, or how many there are each day.`;

const changed = (question: string, view: SavedView) => {
  const { components } = newestVersion(view);
  const kind = /line|area|bar/i.exec(question)?.[0].toLowerCase();
  const hasChart = Object.values(components).some(({ component }) => component === "Chart");
  if (kind === undefined || !hasChart)
    return "I can draw a chart of this view as a line, an area or bars. Ask for one of them.";
  const answer = viewMarkdown(
    Object.fromEntries(
      Object.entries(components).map(([id, component]) => [
        id,
        component.component === "Chart" ? { ...component, kind } : component,
      ]),
    ),
    catalog,
  );
  return answer ?? "I cannot change this view.";
};

export const answerTo = (question: string, runs: readonly Run[], changing?: SavedView) => {
  if (changing) return changed(question, changing);
  if (/fail|wrong|problem/i.test(question)) return whyFailed(runs);
  if (/status|look through/i.test(question)) return byStatus;
  if (/day|many|often/i.test(question)) return perDay;
  return overview(runs);
};
