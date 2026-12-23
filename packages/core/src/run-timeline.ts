import type { AgentStatusState } from "./agent-progress.ts";
import type { TimeRange } from "./engines/time/scale.ts";

export interface RunSpan {
  status: AgentStatusState;
  start: number;
  end?: number;
}

export interface RunTimelineRow {
  id: string;
  title: string;
  kind?: "run" | "tool-call";
  status: AgentStatusState;
  start: number;
  spans: readonly RunSpan[];
  agent?: string;
  children?: readonly RunTimelineRow[];
}

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const tickSteps = [
  1,
  2,
  5,
  10,
  20,
  50,
  100,
  200,
  500,
  ...[1, 2, 5, 10, 15, 30].map((count) => count * second),
  ...[1, 2, 5, 10, 15, 30].map((count) => count * minute),
  ...[1, 2, 3, 6, 12].map((count) => count * hour),
];

export const elapsedTicks = (duration: number, most = 5): number[] => {
  const step =
    tickSteps.find((size) => duration / size <= most) ?? Math.ceil(duration / most / day) * day;
  const labelRoom = duration * 0.15;
  return Array.from(
    { length: Math.ceil((duration - labelRoom) / step) },
    (_, index) => index * step,
  );
};

const units = [
  ["day", day],
  ["hour", hour],
  ["minute", minute],
  ["second", second],
] as const;

const formatters = new Map<string, Intl.NumberFormat>();

const unitFormatter = (
  locale: string | undefined,
  unit: string,
  unitDisplay: "narrow" | "long",
  maximumFractionDigits: number,
) => {
  const key = [locale, unit, unitDisplay, maximumFractionDigits].join();
  const formatter =
    formatters.get(key) ??
    new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay, maximumFractionDigits });
  formatters.set(key, formatter);
  return formatter;
};

export const formatElapsed = (
  elapsed: number,
  locale?: string,
  unitDisplay: "narrow" | "long" = "narrow",
): string => {
  const format = (value: number, unit: string, digits = 0) =>
    unitFormatter(locale, unit, unitDisplay, digits).format(value);
  if (elapsed < 9.95 * second) return format(elapsed / second, "second", 1);
  let left = Math.round(elapsed / second) * second;
  const first = units.findIndex(([, size]) => left >= size);
  return units
    .slice(first, first + 2)
    .flatMap(([unit, size]) => {
      const count = Math.floor(left / size);
      left -= count * size;
      return count === 0 ? [] : [format(count, unit)];
    })
    .join(" ");
};

export const flatRunRows = (
  rows: readonly RunTimelineRow[],
  isOpen: (row: RunTimelineRow) => boolean = () => true,
): RunTimelineRow[] =>
  rows.flatMap((row) => [
    row,
    ...(row.children && isOpen(row) ? flatRunRows(row.children, isOpen) : []),
  ]);

export const isTimelineBranch = ({ children }: RunTimelineRow) => (children?.length ?? 0) > 0;

const isSameSpan = (a: RunSpan, b: RunSpan | undefined) =>
  a.status === b?.status && a.start === b.start && a.end === b.end;

const looksSame = (a: RunTimelineRow, b: RunTimelineRow) =>
  a.title === b.title &&
  a.status === b.status &&
  a.start === b.start &&
  a.agent === b.agent &&
  isTimelineBranch(a) === isTimelineBranch(b) &&
  a.spans.length === b.spans.length &&
  a.spans.every((span, index) => isSameSpan(span, b.spans[index]));

export const keepRunRows = (
  before: readonly RunTimelineRow[],
  after: readonly RunTimelineRow[],
): RunTimelineRow[] => {
  const known = new Map(before.map((row) => [row.id, row]));
  return after.map((row) => {
    const old = known.get(row.id);
    return old && looksSame(old, row) ? old : row;
  });
};

export const startsRuns = ({ children }: RunTimelineRow) =>
  children?.some(({ kind }) => kind !== "tool-call") ?? false;

export const runTimelineRange = (
  rows: readonly RunTimelineRow[],
  { start, end }: { start?: number | undefined; end?: number | undefined } = {},
): TimeRange => {
  let first = start ?? Infinity;
  let last = end ?? -Infinity;
  for (const row of flatRunRows(rows)) {
    if (start === undefined) first = Math.min(first, row.start);
    if (end === undefined)
      for (const span of row.spans) last = Math.max(last, span.end ?? span.start);
  }
  if (!Number.isFinite(first)) first = Number.isFinite(last) ? last : 0;
  return { start: first, end: last > first ? last : first + second };
};

export const endOfRunSpan = ({ start, end }: RunSpan, now: () => number): number =>
  end ?? Math.max(now(), start);

export const lengthOfRunRow = ({ start, spans }: RunTimelineRow, now: () => number): number => {
  const last = spans.at(-1);
  return last ? endOfRunSpan(last, now) - start : 0;
};

export const timeInRunStatus = (
  { spans }: Pick<RunTimelineRow, "spans">,
  now: () => number,
): [status: AgentStatusState, duration: number][] => {
  const totals = new Map<AgentStatusState, number>();
  for (const span of spans)
    totals.set(span.status, (totals.get(span.status) ?? 0) + endOfRunSpan(span, now) - span.start);
  return [...totals].filter(([, duration]) => duration > 0);
};
