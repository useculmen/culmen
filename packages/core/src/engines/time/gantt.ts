import { pickedDateFormat } from "../../date-format.ts";
import { dateOfDay, dayOf, weekdayOf, type DaySpan, type Weekday } from "./days.ts";
import type { PlannedTask } from "./task-plan.ts";

export const ganttScales = ["day", "week", "month"] as const;

export type GanttScale = (typeof ganttScales)[number];

export const ganttDaySize: Readonly<Record<GanttScale, number>> = {
  day: 2.25,
  week: 0.875,
  month: 0.25,
};

export const ganttRowSize = 2.5;

export interface GanttTick extends DaySpan {
  key: string;
  label: string;
}

const day = (date: string) => dayOf(date)!;

const startOfMonth = (at: number, by = 0) => {
  const date = new Date(at * 86_400_000);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + by, 1) / 86_400_000;
};

const startOfYear = (at: number, by = 0) =>
  day(`${String(Number(dateOfDay(at).slice(0, 4)) + by).padStart(4, "0")}-01-01`);

const startOfWeek = (at: number, weekStartsOn: Weekday, by = 0) =>
  at - ((weekdayOf(at) - weekStartsOn + 7) % 7) + by * 7;

export const ganttRange = (
  span: DaySpan | undefined,
  scale: GanttScale,
  today: number,
  weekStartsOn: Weekday = 1,
): DaySpan => {
  const { start, end } = span ?? { start: today, end: today + 1 };
  return scale === "month"
    ? { start: startOfMonth(start, -1), end: startOfMonth(end, 4) }
    : {
        start: startOfWeek(start, weekStartsOn, -1),
        end: startOfWeek(end, weekStartsOn, scale === "day" ? 4 : 8),
      };
};

const ticks = (
  within: DaySpan,
  first: number,
  next: (at: number) => number,
  label: (at: number) => string,
): GanttTick[] => {
  const all: GanttTick[] = [];
  for (let at = first; at < within.end; at = next(at))
    all.push({ key: dateOfDay(at), start: at, end: next(at), label: label(at) });
  return all;
};

export const ganttTicks = (
  within: DaySpan,
  scale: GanttScale,
  { locale, weekStartsOn = 1 }: { locale?: string | undefined; weekStartsOn?: Weekday } = {},
): { major: GanttTick[]; minor: GanttTick[] } => {
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = pickedDateFormat(locale, { ...options, timeZone: "UTC" });
    return (at: number) => formatter.format(at * 86_400_000);
  };
  const months = (options: Intl.DateTimeFormatOptions) =>
    ticks(within, startOfMonth(within.start), (at) => startOfMonth(at, 1), format(options));
  if (scale === "month")
    return {
      major: ticks(
        within,
        startOfYear(within.start),
        (at) => startOfYear(at, 1),
        format({ year: "numeric" }),
      ),
      minor: months({ month: "short" }),
    };
  const number = format({ day: "numeric" });
  return {
    major: months({ month: "long", year: "numeric" }),
    minor:
      scale === "day"
        ? ticks(within, within.start, (at) => at + 1, number)
        : ticks(within, startOfWeek(within.start, weekStartsOn), (at) => at + 7, number),
  };
};

export const freeDays = (within: DaySpan, works: (day: number) => boolean): DaySpan[] => {
  const free: DaySpan[] = [];
  for (let at = within.start; at < within.end; at += 1) {
    if (works(at)) continue;
    const last = free.at(-1);
    if (last?.end === at) last.end = at + 1;
    else free.push({ start: at, end: at + 1 });
  }
  return free;
};

export const shownTasks = <T extends { id: string }>(
  rows: readonly PlannedTask<T>[],
  collapsed: ReadonlySet<string>,
): PlannedTask<T>[] => {
  const shown: PlannedTask<T>[] = [];
  let hiddenBelow = Infinity;
  for (const row of rows) {
    if (row.depth > hiddenBelow) continue;
    hiddenBelow = collapsed.has(row.task.id) && row.children.length > 0 ? row.depth : Infinity;
    shown.push(row);
  }
  return shown;
};

export interface LinkEnd {
  row: number;
  span: DaySpan;
  milestone: boolean;
}

const unit = 16;

export const linkPath = (from: LinkEnd, to: LinkEnd, scale: GanttScale, first: number): string => {
  const size = ganttDaySize[scale] * unit;
  const height = ganttRowSize * unit;
  const middle = ({ span }: LinkEnd) => ((span.start + span.end) / 2 - first) * size;
  const x1 = Math.round(from.milestone ? middle(from) + 7 : (from.span.end - first) * size);
  const x2 = Math.round(to.milestone ? middle(to) - 8 : (to.span.start - first) * size) - 2;
  const y1 = (from.row + 0.5) * height;
  const y2 = (to.row + 0.5) * height;
  if (x2 - x1 >= 12) return `M${x1} ${y1}H${x2 - 8}V${y2}H${x2}`;
  if (Math.abs(x2 - x1) < 12)
    return `M${x1} ${y1}h5V${y2 + (y2 > y1 ? -1 : 1) * (to.milestone ? 8 : 13)}`;
  const between = y2 > y1 ? to.row * height : (to.row + 1) * height;
  return `M${x1} ${y1}h6V${between}H${x2 - 8}V${y2}H${x2}`;
};

export interface GanttCell {
  row: number;
  column: number;
}

export const nextCell = (
  { row, column }: GanttCell,
  key: string,
  { rows, columns, page, jump }: { rows: number; columns: number; page: number; jump: boolean },
): GanttCell | undefined => {
  const at = (nextRow: number, nextColumn = column) => ({
    row: Math.min(Math.max(nextRow, 0), rows - 1),
    column: Math.min(Math.max(nextColumn, 0), columns - 1),
  });
  if (key === "ArrowDown") return at(row + 1);
  if (key === "ArrowUp") return at(row - 1);
  if (key === "ArrowRight") return at(row, column + 1);
  if (key === "ArrowLeft") return at(row, column - 1);
  if (key === "PageDown") return at(row + page);
  if (key === "PageUp") return at(row - page);
  if (key === "Home") return jump ? at(0, 0) : at(row, 0);
  if (key === "End") return jump ? at(rows - 1, columns - 1) : at(row, columns - 1);
  return undefined;
};
