const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

const fixedUnits = { minute, hour, day, week: 7 * day } as const;

export type TimeUnit = keyof typeof fixedUnits | "month" | "year";

export interface TimeInterval {
  unit: TimeUnit;
  step?: number;
}

export interface TimeCalendar {
  timeZone?: string | undefined;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

const clocks = new Map<string, Intl.DateTimeFormat>();

const clockOf = (timeZone: string) => {
  const known = clocks.get(timeZone);
  if (known) return known;
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  clocks.set(timeZone, clock);
  return clock;
};

const modulo = (value: number, size: number) => ((value % size) + size) % size;

const readOffset = (time: number, timeZone: string) => {
  const part = Object.fromEntries(
    clockOf(timeZone)
      .formatToParts(time)
      .map(({ type, value }) => [type, Number(value)]),
  ) as Record<Intl.DateTimeFormatPartTypes, number>;
  const shown = Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second);
  return shown - (time - modulo(time, 1000));
};

const offsets = new Map<string, number | null>();

const offsetAllDay = (index: number, timeZone: string) => {
  const key = `${timeZone} ${index}`;
  const known = offsets.get(key);
  if (known !== undefined) return known;
  const first = readOffset(index * day, timeZone);
  const offset = readOffset((index + 1) * day - 1000, timeZone) === first ? first : null;
  if (offsets.size >= 10_000) offsets.clear();
  offsets.set(key, offset);
  return offset;
};

const offsetAt = (time: number, timeZone = "UTC") =>
  timeZone === "UTC"
    ? 0
    : (offsetAllDay(Math.floor(time / day), timeZone) ?? readOffset(time, timeZone));

const wallAt = (time: number, timeZone?: string) => time + offsetAt(time, timeZone);

export const dateOf = (time: number, { timeZone }: Pick<TimeCalendar, "timeZone"> = {}) =>
  new Date(wallAt(time, timeZone)).toISOString().slice(0, 10);

const timeAtWall = (wall: number, timeZone?: string) => {
  const before = wall - offsetAt(wall - day, timeZone);
  const after = wall - offsetAt(wall + day, timeZone);
  if (before === after) return before;
  const real = [before, after].filter((time) => wallAt(time, timeZone) === wall);
  return real.length > 0 ? Math.min(...real) : before;
};

const stepOf = ({ step = 1 }: TimeInterval) => {
  if (!Number.isInteger(step) || step < 1)
    throw new RangeError(`A time interval takes a whole step of 1 or more, not ${step}.`);
  return step;
};

const fixedSize = (interval: TimeInterval) =>
  interval.unit === "month" || interval.unit === "year"
    ? undefined
    : fixedUnits[interval.unit] * stepOf(interval);

const wallStart = (
  wall: number,
  interval: TimeInterval,
  weekStartsOn: number,
  stepsAhead: number,
) => {
  const size = fixedSize(interval);
  if (size !== undefined) {
    const shift = interval.unit === "week" ? modulo(4 - weekStartsOn, 7) * day : 0;
    return wall - modulo(wall + shift, size) + stepsAhead * size;
  }
  const months = stepOf(interval) * (interval.unit === "year" ? 12 : 1);
  const date = new Date(wall);
  const index = date.getUTCFullYear() * 12 + date.getUTCMonth();
  return Date.UTC(0, index - modulo(index, months) + stepsAhead * months - 1900 * 12);
};

const clockBounds = (
  time: number,
  interval: TimeInterval,
  { timeZone, weekStartsOn = 1 }: TimeCalendar,
) => {
  const wall = wallAt(time, timeZone);
  return [-1, 0, 1, 2].map((steps) =>
    timeAtWall(wallStart(wall, interval, weekStartsOn, steps), timeZone),
  );
};

const shortStart = (time: number, size: number, timeZone?: string) =>
  time - modulo(wallAt(time, timeZone), size);

export const startOfInterval = (
  time: number,
  interval: TimeInterval,
  calendar: TimeCalendar = {},
): number => {
  const size = fixedSize(interval);
  if (size === undefined || size > hour)
    return Math.max(...clockBounds(time, interval, calendar).filter((bound) => bound <= time));
  const { timeZone } = calendar;
  const start = shortStart(time, size, timeZone);
  if (offsetAt(start, timeZone) === offsetAt(time, timeZone)) return start;
  let earlier = shortStart(start, size, timeZone);
  let next = startOfNextInterval(earlier, interval, calendar);
  while (next <= time) {
    earlier = next;
    next = startOfNextInterval(earlier, interval, calendar);
  }
  return earlier;
};

export const startOfNextInterval = (
  time: number,
  interval: TimeInterval,
  calendar: TimeCalendar = {},
): number => {
  const size = fixedSize(interval);
  return size === undefined || size > hour
    ? Math.min(...clockBounds(time, interval, calendar).filter((bound) => bound > time))
    : shortStart(time, size, calendar.timeZone) + size;
};

const iso =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(?:(Z)|([+-])([01]\d|2[0-3]):?([0-5]\d))?)?$/;

export const readTime = (
  value: string | number | Date,
  { timeZone }: Pick<TimeCalendar, "timeZone"> = {},
): number | undefined => {
  if (typeof value !== "string") return Number.isFinite(Number(value)) ? Number(value) : undefined;
  const match = iso.exec(value);
  if (!match) return undefined;
  const [year, month, date, hours, minutes, seconds] = match
    .slice(1, 7)
    .map((part) => Number(part ?? 0)) as [number, number, number, number, number, number];
  const wall =
    Date.UTC(year, month - 1, date, hours, minutes, seconds) +
    Number((match[7] ?? "").slice(0, 3).padEnd(3, "0"));
  const real = new Date(wall);
  if (
    real.getUTCFullYear() !== year ||
    real.getUTCMonth() !== month - 1 ||
    real.getUTCDate() !== date ||
    real.getUTCHours() !== hours ||
    real.getUTCMinutes() !== minutes ||
    real.getUTCSeconds() !== seconds
  )
    return undefined;
  if (match[8]) return wall;
  if (!match[9]) return timeAtWall(wall, timeZone);
  const offset = Number(match[10]) * hour + Number(match[11]) * minute;
  return match[9] === "-" ? wall + offset : wall - offset;
};

export const isLocal = (value: string) => {
  const match = iso.exec(value);
  return match !== null && !match[8] && !match[9];
};

export const writeTime = (
  time: number,
  like: string,
  { timeZone }: Pick<TimeCalendar, "timeZone"> = {},
): string => {
  const match = iso.exec(like);
  if (match && !match[4]) return dateOf(time, { timeZone });
  const marked = match !== null && !isLocal(like);
  const text = new Date(marked ? time : wallAt(time, timeZone)).toISOString().slice(0, -1);
  return `${text.replace(/(:00)?\.000$/, "")}${marked ? "Z" : ""}`;
};
