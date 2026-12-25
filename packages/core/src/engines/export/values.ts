import type { FilterField } from "../../filter.ts";
import type { ExportValue } from "./index.ts";

export interface ExportSource<T extends object> extends Pick<FilterField, "type" | "options"> {
  exportValue?: false | ((row: T) => ExportValue);
}

const mostDigits = 15;

const startsFormula = /^[=+\-@\t\r\n＝＋－＠]/;

export const guardFormula = (text: string): string =>
  startsFormula.test(text) ? `'${text}` : text;

export const dayText = (date: Date): string => date.toISOString().slice(0, 10);

export const isUsable = (value: ExportValue): boolean =>
  typeof value === "number"
    ? Number.isFinite(value)
    : value instanceof Date
      ? !Number.isNaN(value.getTime())
      : value !== null && value !== "";

const calendarDay = (text: string): Date | undefined => {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  const date = new Date(day ?? Number.NaN);
  return isUsable(date) && dayText(date) === day ? date : undefined;
};

const plainValue = (value: unknown): ExportValue => {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean" || typeof value === "string") return value;
  if (typeof value === "number" || value instanceof Date) return isUsable(value) ? value : null;
  if (typeof value === "bigint") {
    const text = String(value);
    return text.replace("-", "").length > mostDigits ? text : Number(value);
  }
  return Array.isArray(value) ? value.join(", ") : String(value);
};

export const exportValueOf = <T extends object>(
  column: ExportSource<T>,
  value: unknown,
  row: T,
): ExportValue => {
  const given = column.exportValue ? column.exportValue(row) : value;
  if (column.type === "date" && typeof given === "string") return calendarDay(given) ?? given;
  if (column.exportValue) return plainValue(given);
  const isChoice = column.type === undefined || column.type === "choice";
  const option = isChoice
    ? column.options?.find((entry) => typeof entry !== "string" && entry.value === String(value))
    : undefined;
  return typeof option === "object" ? option.label : plainValue(value);
};
