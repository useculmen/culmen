import { announce, readableText } from "./announce.ts";
import { dateFormat } from "./date-format.ts";
import { lastDays } from "./last-days.ts";
import type { periodPickerMessages } from "./messages/period-picker.ts";
import { isPeriod, periodOf, readPeriod, shiftPeriod, type PeriodUnit } from "./period.ts";
import type { TranslateGroup } from "./translate.ts";

export interface PeriodWords {
  t: TranslateGroup<typeof periodPickerMessages>;
  locale: string | undefined;
}

export interface PeriodRules {
  unit: PeriodUnit;
  min: string | undefined;
  max: string | undefined;
}

export interface PeriodOption {
  value: string;
  text: string;
  name: string;
}

const firstYear = 1;
const lastYear = 9999;

export const yearsShown = (unit: PeriodUnit): number => (unit === "year" ? 12 : 1);

export const periodColumns = (unit: PeriodUnit): number => (unit === "quarter" ? 4 : 3);

const writeYear = (year: number) => String(year).padStart(4, "0");

const yearOf = (value: string) => Number(value.slice(0, 4));

const quarterName = (quarter: string, { t }: PeriodWords) => t("periodPicker.quarter", { quarter });

const formatMonth = (value: string, { locale }: PeriodWords, options: Intl.DateTimeFormatOptions) =>
  dateFormat(locale, {
    ...options,
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "UTC",
  }).format(new Date(`${value}-01T00:00:00Z`));

export const periodText = (value: string, words: PeriodWords): string => {
  if (isPeriod(value, "month"))
    return formatMonth(value, words, { month: "long", year: "numeric" });
  if (isPeriod(value, "quarter"))
    return `${quarterName(value.slice(-1), words)} ${value.slice(0, 4)}`;
  return value;
};

export const clampPeriod = (value: string, { min, max }: PeriodRules): string => {
  if (min !== undefined && value < min) return min;
  return max !== undefined && value > max ? max : value;
};

export const isOutsidePeriods = (value: string, rules: PeriodRules): boolean =>
  !isPeriod(value, rules.unit) || clampPeriod(value, rules) !== value;

export const currentPeriod = (unit: PeriodUnit, today?: string): string =>
  periodOf(today ?? lastDays(1)[1], unit);

export const readTypedPeriod = (
  text: string,
  unit: PeriodUnit,
  words: PeriodWords,
): string | null | undefined => {
  if (text.trim() === "") return null;
  if (unit !== "quarter") return readPeriod(text, unit, words.locale);
  const plain = ["1", "2", "3", "4"].reduce(
    (typed, quarter) => typed.replace(quarterName(quarter, words), `Q${quarter}`),
    text,
  );
  return readPeriod(plain, unit);
};

export const describePeriodProblem = (
  value: string | undefined,
  rules: PeriodRules,
  words: PeriodWords,
  today?: string,
): string | undefined => {
  const { t } = words;
  const { unit, min, max } = rules;
  if (value === undefined) {
    const example = periodText(clampPeriod(currentPeriod(unit, today), rules), words);
    if (unit === "month") return t("periodPicker.notMonth", { example });
    return t(unit === "quarter" ? "periodPicker.notQuarter" : "periodPicker.notYear", { example });
  }
  if (min !== undefined && value < min)
    return t("periodPicker.early", { min: periodText(min, words) });
  if (max !== undefined && value > max)
    return t("periodPicker.late", { max: periodText(max, words) });
  return undefined;
};

export const describeRefusedPeriod = (
  text: string,
  rules: PeriodRules,
  words: PeriodWords,
  today?: string,
): string => {
  const value = readTypedPeriod(text, rules.unit, words) ?? undefined;
  const problem = describePeriodProblem(value, rules, words, today);
  if (value === undefined || problem !== undefined) return problem!;
  return words.t("periodPicker.confirm", { value: periodText(value, words) });
};

export const announcePeriodError = (input: HTMLInputElement) => {
  const described = input.getAttribute("aria-describedby")?.split(" ") ?? [];
  const error = input.ownerDocument.getElementById(described.at(-1) ?? "");
  if (error) announce(readableText(error), { from: input });
};

export const choosePeriodText = (unit: PeriodUnit, { t }: PeriodWords): string => {
  if (unit === "month") return t("periodPicker.chooseMonth");
  return t(unit === "quarter" ? "periodPicker.chooseQuarter" : "periodPicker.chooseYear");
};

export const turnPeriodsText = (unit: PeriodUnit, by: -1 | 1, { t }: PeriodWords): string => {
  if (unit === "year") return t(by < 0 ? "periodPicker.previousYears" : "periodPicker.nextYears");
  return t(by < 0 ? "periodPicker.previousYear" : "periodPicker.nextYear");
};

export const yearFor = (value: string, unit: PeriodUnit, shown?: number): number => {
  const span = yearsShown(unit);
  const from = shown ?? 0;
  return from + Math.floor((yearOf(value) - from) / span) * span;
};

export const periodHeading = (year: number, unit: PeriodUnit): string =>
  unit === "year"
    ? `${Math.max(year, firstYear)} – ${Math.min(year + yearsShown(unit) - 1, lastYear)}`
    : String(year);

export const periodRows = (
  year: number,
  unit: PeriodUnit,
  words: PeriodWords,
): readonly (readonly PeriodOption[])[] => {
  const values =
    unit === "year"
      ? Array.from({ length: yearsShown(unit) }, (_, index) => year + index)
          .filter((each) => each >= firstYear && each <= lastYear)
          .map(writeYear)
      : Array.from({ length: unit === "month" ? 12 : 4 }, (_, index) =>
          shiftPeriod(unit === "month" ? `${writeYear(year)}-01` : `${writeYear(year)}-Q1`, index),
        );
  const columns = periodColumns(unit);
  return Array.from({ length: Math.ceil(values.length / columns) }, (_, row) =>
    values.slice(row * columns, (row + 1) * columns).map((value) => ({
      value,
      name: periodText(value, words),
      text:
        unit === "month"
          ? formatMonth(value, words, { month: "long" })
          : unit === "quarter"
            ? quarterName(value.slice(-1), words)
            : value,
    })),
  );
};

export const canTurnPeriods = (year: number, by: -1 | 1, { unit, min, max }: PeriodRules) =>
  by < 0
    ? year > Math.max(firstYear, min === undefined ? 0 : yearOf(min))
    : year + yearsShown(unit) <= Math.min(lastYear, max === undefined ? lastYear : yearOf(max));

export const tabStopOf = (
  options: readonly PeriodOption[],
  preferred: readonly (string | null | undefined)[],
  rules: PeriodRules,
): string | undefined => {
  const open = options.map(({ value }) => value).filter((value) => !isOutsidePeriods(value, rules));
  return preferred.find((value) => value != null && open.includes(value)) ?? open[0];
};

export const movePeriod = (
  { key, altKey, ctrlKey, metaKey }: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey">,
  from: string,
  options: readonly PeriodOption[],
  rules: PeriodRules,
  isRightToLeft: boolean,
): string | undefined => {
  if (altKey || ctrlKey || metaKey) return undefined;
  const columns = periodColumns(rules.unit);
  const column = options.findIndex(({ value }) => value === from) % columns;
  const page = rules.unit === "quarter" ? 4 : 12;
  const forward = isRightToLeft ? -1 : 1;
  const steps: Record<string, number> = {
    ArrowLeft: -forward,
    ArrowRight: forward,
    ArrowUp: -columns,
    ArrowDown: columns,
    Home: -column,
    End: columns - 1 - column,
    PageUp: -page,
    PageDown: page,
  };
  const by = steps[key];
  return by === undefined ? undefined : clampPeriod(shiftPeriod(from, by), rules);
};
