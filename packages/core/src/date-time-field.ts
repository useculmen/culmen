import { dateOf, readTime, writeTime } from "./engines/time/calendar.ts";
import { formatDate } from "./format.ts";
import type { dateTimeFieldMessages } from "./messages/date-time-field.ts";
import type { TranslateGroup } from "./translate.ts";

export interface DateTimeParts {
  readonly date: string | null;
  readonly time: string | null;
  readonly isSecond: boolean;
  readonly isUnreadable?: boolean;
}

export interface DateTimeLimits {
  readonly timeZone: string | undefined;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
}

export type DateTimeProblem = "noDate" | "noTime" | "skipped" | "tooEarly" | "tooLate";

export interface SettledDateTime {
  readonly value: string | null;
  readonly problem: DateTimeProblem | undefined;
  readonly wrongPart: "date" | "time" | undefined;
  readonly isRepeated: boolean;
}

export interface DateTimeDraft {
  readonly parts: DateTimeParts;
  readonly reported: string | null;
  readonly before: string | null;
  readonly timeZone: string;
}

const minute = 60_000;
const day = 86_400_000;
const localForm = "2000-01-01T00:00";

export const noDateTime: DateTimeParts = { date: null, time: null, isSecond: false };

export const browserTimeZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

export const currentDay = (timeZone: string | undefined) =>
  timeZone === undefined ? undefined : dateOf(Date.now(), { timeZone });

const offsetAt = (time: number, timeZone: string | undefined) =>
  readTime(`${writeTime(time, localForm, { timeZone })}Z`)! - time;

const instantsOf = (date: string, time: string, timeZone: string | undefined) => {
  const wall = readTime(`${date}T${time}Z`);
  if (wall === undefined) return [];
  const found = [-day, day]
    .map((away) => wall - offsetAt(wall + away, timeZone))
    .filter((instant) => instant + offsetAt(instant, timeZone) === wall);
  return [...new Set(found)].toSorted((one, other) => one - other);
};

export const dateTimeParts = (value: string | null, timeZone: string): DateTimeParts => {
  const instant = value === null ? undefined : readTime(value, { timeZone });
  if (instant === undefined) return noDateTime;
  const local = writeTime(instant, localForm, { timeZone });
  const date = local.slice(0, 10);
  const time = local.slice(11, 16);
  const second = instantsOf(date, time, timeZone)[1];
  return { date, time, isSecond: second !== undefined && instant >= second };
};

export const followDraft = (
  draft: DateTimeDraft,
  held: string | null,
): DateTimeDraft | undefined => {
  if (held !== draft.reported) return held === draft.before ? draft : undefined;
  return draft.before === held ? draft : { ...draft, before: held };
};

export const shownDateTime = (
  held: string | null,
  draft: DateTimeDraft | undefined,
  timeZone: string,
): DateTimeParts =>
  draft?.reported === held && draft.timeZone === timeZone
    ? draft.parts
    : dateTimeParts(held, timeZone);

export const dateLimits = ({ min, max, timeZone }: DateTimeLimits) => {
  const dayOf = (limit: string | undefined) => {
    const instant = limit === undefined ? undefined : readTime(limit, { timeZone });
    return instant === undefined ? undefined : dateOf(instant, { timeZone });
  };
  return { min: dayOf(min), max: dayOf(max) };
};

export const dayProblem = (date: string | null, limits: DateTimeLimits) => {
  const { min, max } = dateLimits(limits);
  if (date !== null && min !== undefined && date < min) return "tooEarly";
  if (date !== null && max !== undefined && date > max) return "tooLate";
  return undefined;
};

const refuse = (
  problem?: DateTimeProblem,
  wrongPart?: "date" | "time",
  isRepeated = false,
): SettledDateTime => ({ value: null, problem, wrongPart, isRepeated });

export const settleDateTime = (
  { date, time, isSecond, isUnreadable }: DateTimeParts,
  limits: DateTimeLimits,
): SettledDateTime => {
  if (isUnreadable || (date === null && time === null)) return refuse();
  if (date === null) return refuse("noDate", "date");
  const wrongDay = dayProblem(date, limits);
  if (wrongDay) return refuse(wrongDay, "date");
  if (time === null) return refuse("noTime", "time");
  const { timeZone, min, max } = limits;
  const [first, second] = instantsOf(date, time, timeZone);
  if (first === undefined) return refuse("skipped", "time");
  const isRepeated = second !== undefined;
  const instant = isSecond ? (second ?? first) : first;
  const earliest = min === undefined ? undefined : readTime(min, { timeZone });
  const latest = max === undefined ? undefined : readTime(max, { timeZone });
  if (earliest !== undefined && instant < Math.floor(earliest / minute) * minute)
    return refuse("tooEarly", "time", isRepeated);
  if (latest !== undefined && instant > latest) return refuse("tooLate", "time", isRepeated);
  return {
    value: new Date(instant).toISOString(),
    problem: undefined,
    wrongPart: undefined,
    isRepeated,
  };
};

export const describeDateTimeProblem = (
  problem: DateTimeProblem,
  { min = "", max = "", timeZone }: DateTimeLimits,
  t: TranslateGroup<typeof dateTimeFieldMessages>,
  locale: string | undefined,
): string => {
  const limitText = (limit: string) => formatDate(limit, "date-time", { locale, timeZone });
  if (problem === "tooEarly") return t("dateTimeField.tooEarly", { limit: limitText(min) });
  if (problem === "tooLate") return t("dateTimeField.tooLate", { limit: limitText(max) });
  return t(`dateTimeField.${problem}`);
};

export const isProblemShown = (
  problem: DateTimeProblem | undefined,
  leftWithDateText: string | undefined,
): problem is DateTimeProblem => {
  if (problem === "noTime") return leftWithDateText !== undefined;
  if (problem === "noDate") return leftWithDateText === "";
  return problem !== undefined;
};

const dateInput = (group: HTMLElement) => group.querySelector("input")!;

export const dateTextOnLeave = (group: HTMLElement, event: { relatedTarget: EventTarget | null }) =>
  group.contains(event.relatedTarget as Node | null) ||
  group.querySelector('[aria-expanded="true"]')
    ? undefined
    : dateInput(group).value;

export const isTypingDate = (group: HTMLElement, event: { target: EventTarget | null }) =>
  event.target === dateInput(group);

export const isDateRefused = (group: HTMLElement) => dateInput(group).validity.customError;

export const dropDateText = (group: HTMLElement) => {
  const input = dateInput(group);
  input.setRangeText("", 0, input.value.length);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: input }));
};
