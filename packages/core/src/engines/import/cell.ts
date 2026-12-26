import { isSafeUrl } from "../../contract.ts";
import { settleDateTime } from "../../date-time-field.ts";
import { translateGroup } from "../../translate.ts";
import { optionsOf, problemsWith, refusedProblem, settledValue } from "../form/values.ts";
import type { ImportField } from "./fields.ts";
import {
  describeCellProblem,
  importTexts,
  type CellProblem,
  type ImportTranslate,
} from "./texts.ts";

export type DateOrder = "dmy" | "mdy";

export type DecimalMark = "." | ",";

export interface ColumnFormat {
  readonly dateOrder?: DateOrder | undefined;
  readonly decimal?: DecimalMark | undefined;
  readonly isAmbiguous: boolean;
  readonly isMixedCurrency?: boolean;
}

export type CellReading = { value: unknown } | { problem: CellProblem };

const ownProblems = new Map<string, { problem: CellProblem }>();

const own = (name: string): { problem: CellProblem } => {
  const known = ownProblems.get(name) ?? {
    problem: { message: `dataImport.problem.${name}` as "dataImport.problem.year" },
  };
  ownProblems.set(name, known);
  return known;
};

const otherDigit = /(?![0-9])\p{Nd}/u;

export const startsLikeFormula = (text: string): boolean => /^[=+\-@\t\r]/.test(text);

export const plainText = (text: string): string =>
  text.startsWith("'") && startsLikeFormula(text.slice(1)) ? text.slice(1) : text;

const yearFirst = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/;
const yearLast = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/;
const shortYear = /^\d{1,2}([-/.])\d{1,2}\1\d{2}$/;
const midnight = /[T ]0?0:00(?::00(?:\.0+)?)?$/;

const dayOf = (year: string, month: string, day: string) =>
  `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;

type DayReading =
  | { day: string; order?: DateOrder }
  | { problem: "year" | "unclearDate" | "digits" }
  | undefined;

const readDay = (text: string, order: DateOrder | undefined): DayReading => {
  const iso = yearFirst.exec(text);
  if (iso) return { day: dayOf(iso[1]!, iso[3]!, iso[4]!) };
  const late = yearLast.exec(text);
  if (!late) {
    if (shortYear.test(text)) return { problem: "year" };
    return otherDigit.test(text) ? { problem: "digits" } : undefined;
  }
  const [, first = "", , second = "", year = ""] = late;
  const dayFirst = { day: dayOf(year, second, first), order: "dmy" } as const;
  const monthFirst = { day: dayOf(year, first, second), order: "mdy" } as const;
  if (order !== undefined) return order === "dmy" ? dayFirst : monthFirst;
  const [a, b] = [Number(first), Number(second)];
  if (a === b) return { day: dayFirst.day };
  if (a > 12) return b > 12 ? undefined : dayFirst;
  return b > 12 ? monthFirst : { problem: "unclearDate" };
};

const dateTime =
  /^(\S+?)(?:[T ]|\s+)(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?(?:\s*([AP]M))?(?:\s*(Z|[+-]\d{2}:?\d{2}))?$/i;

const splitDateTime = (text: string) => {
  const match = dateTime.exec(text);
  if (!match) return undefined;
  const [, day = "", hour = "", minutes, seconds = "00", fraction, half, zone] = match;
  const hours = Number(hour);
  const isWrongHour = half ? hours < 1 || hours > 12 : hours > 23;
  if (isWrongHour) return { day, time: undefined, zone: undefined };
  const shift = half?.toUpperCase() === "PM" ? 12 : 0;
  const clock = String(half ? (hours % 12) + shift : hours).padStart(2, "0");
  return {
    day,
    time: `${clock}:${minutes}:${seconds}${fraction === undefined ? "" : `.${fraction}`}`,
    zone: zone?.toUpperCase().replace(/^(...)(\d\d)$/, "$1:$2"),
  };
};

const amount =
  /^(?:([-+−])\s*)?(?:(\p{Sc}|[A-Z]{3}(?=[\s\d.,]))\s*)?(?:([-+−])\s*)?((?:\d|[.,](?=\d))(?:[\d.,'’\s]*\d)?)\s*(%|\p{Sc}|[A-Z]{3})?$/u;

const groupings: Readonly<Record<DecimalMark, readonly RegExp[]>> = {
  ".": [/^[1-9]\d{0,2}(?:,\d{2,3})*,\d{3}$/, /^[1-9]\d{0,2}(?:([\s'’])\d{3})(?:\1\d{3})*$/],
  ",": [/^[1-9]\d{0,2}(?:\.\d{3})+$/, /^[1-9]\d{0,2}(?:([\s'’])\d{3})(?:\1\d{3})*$/],
};

const partsWith = (digits: string, decimal: DecimalMark) => {
  const [whole = "", fraction, ...more] = digits.split(decimal);
  if (more.length > 0 || (fraction !== undefined && !/^\d+$/.test(fraction))) return undefined;
  if (whole === "" ? fraction === undefined : !/^\d+$/.test(whole))
    if (!groupings[decimal].some((grouping) => grouping.test(whole))) return undefined;
  return `${whole.replaceAll(/\D/g, "") || "0"}${fraction === undefined ? "" : `.${fraction}`}`;
};

let currencyCodes: ReadonlySet<string> | undefined;

const isCurrency = (code: string) =>
  !/^[A-Z]{3}$/.test(code) ||
  (currencyCodes ??= new Set(Intl.supportedValuesOf("currency"))).has(code);

type AmountReading =
  | { value: number; decimal?: DecimalMark; currency?: string }
  | { problem: "unclearNumber" | "long" | "digits"; currency?: string }
  | undefined;

const readAmount = (text: string, decimal: DecimalMark | undefined): AmountReading => {
  const inBrackets = /^\((.+)\)$/s.exec(text)?.[1]?.trim();
  const match = amount.exec(inBrackets ?? text);
  if (!match) return otherDigit.test(text) ? { problem: "digits" } : undefined;
  const [, before, code, after, digits = "", unit] = match;
  const signs = [before, after, inBrackets].filter((sign) => sign !== undefined);
  if (signs.length > 1 || (code !== undefined && unit !== undefined)) return undefined;
  const currency = code ?? (unit === "%" ? undefined : unit);
  if (currency !== undefined && !isCurrency(currency)) return undefined;
  const known = currency === undefined ? {} : { currency };
  const point = partsWith(digits, ".");
  const comma = partsWith(digits, ",");
  const found = decimal === undefined ? (point ?? comma) : decimal === "." ? point : comma;
  if (found === undefined) return undefined;
  if (decimal === undefined && point !== undefined && comma !== undefined && point !== comma)
    return { problem: "unclearNumber", ...known };
  if (found.replace(".", "").replace(/^0+/, "").length > 15) return { problem: "long", ...known };
  const isNegative = inBrackets !== undefined || (signs[0] !== undefined && signs[0] !== "+");
  const size = Number(found);
  return {
    value: isNegative && size !== 0 ? -size : size,
    ...known,
    ...(point !== comma && { decimal: point === undefined ? "," : "." }),
  };
};

export const formatKind = ({ type }: Pick<ImportField, "type">) =>
  type === "date" || type === "date-time"
    ? "date"
    : type === "number" || type === "integer"
      ? "number"
      : undefined;

export const createFormatGuess = (field: ImportField) => {
  const kind = formatKind(field);
  const orders = new Set<DateOrder>();
  const decimals = new Set<DecimalMark>();
  const currencies = new Set<string>();
  let hasUnclear = false;
  return {
    add: (given: string) => {
      const text = plainText(given).trim();
      if (text === "" || kind === undefined) return;
      if (kind === "date") {
        const day =
          field.type === "date" ? text.replace(midnight, "") : (splitDateTime(text)?.day ?? text);
        const found = readDay(day, undefined);
        if (found && "problem" in found) hasUnclear ||= found.problem === "unclearDate";
        else if (found?.order) orders.add(found.order);
        return;
      }
      const found = readAmount(text, undefined);
      if (found?.currency !== undefined) currencies.add(found.currency);
      if (found && "problem" in found) hasUnclear ||= found.problem === "unclearNumber";
      else if (found?.decimal) decimals.add(found.decimal);
    },
    read: (): ColumnFormat => {
      const [dateOrder] = orders.size === 1 ? orders : [];
      const [decimal] = decimals.size === 1 ? decimals : [];
      return {
        ...(dateOrder !== undefined && { dateOrder }),
        ...(decimal !== undefined && { decimal }),
        isAmbiguous: hasUnclear && dateOrder === undefined && decimal === undefined,
        ...(currencies.size > 1 && { isMixedCurrency: true }),
      };
    },
  };
};

export const guessFormat = (field: ImportField, texts: Iterable<string>): ColumnFormat => {
  const guess = createFormatGuess(field);
  for (const text of texts) guess.add(text);
  return guess.read();
};

const wordsFor = {
  true: ["true", "yes", "y", "t", "1"],
  false: ["false", "no", "n", "f", "0"],
} as const;

const foldChoice = (text: string) =>
  text.normalize("NFKC").trim().replaceAll(/\s+/g, " ").toLowerCase();

const addChoice = (known: Map<string, string | null>, key: string, value: string) =>
  known.set(key, known.has(key) && known.get(key) !== value ? null : value);

const choiceReader = (field: ImportField) => {
  const exact = new Map<string, string | null>();
  const loose = new Map<string, string | null>();
  const options = optionsOf(field);
  const values = new Set(options.map(({ value }) => value));
  for (const { value, label } of options) {
    if (!values.has(label)) addChoice(exact, label, value);
    addChoice(loose, foldChoice(label), value);
    addChoice(loose, foldChoice(value), value);
  }
  for (const value of values) exact.set(value, value);
  return (text: string) => exact.get(text) ?? loose.get(foldChoice(text)) ?? undefined;
};

const partsOf = (text: string) =>
  text
    .split(/[;|\n]/.test(text) ? /[;|\n]/ : ",")
    .map((part) => part.trim())
    .filter(Boolean);

export interface CellReaderOptions {
  format?: ColumnFormat | undefined;
  timeZone?: string | undefined;
  t?: ImportTranslate | undefined;
}

export const createCellReader = (
  field: ImportField,
  { format = { isAmbiguous: false }, timeZone, t }: CellReaderOptions = {},
): ((given: string) => CellReading) => {
  const refused: CellReading = { problem: refusedProblem(field, undefined) };
  const choose = choiceReader(field);
  const answers = new Map<string, boolean>([
    ...wordsFor.true.map((word) => [word, true] as const),
    ...wordsFor.false.map((word) => [word, false] as const),
    ...(t
      ? ([
          [foldChoice(t("form.yes")), true],
          [foldChoice(t("form.no")), false],
        ] as const)
      : []),
  ]);

  const convert = (text: string): CellReading => {
    const trimmed = text.trim();
    switch (field.type) {
      case "number":
      case "integer": {
        const found = readAmount(trimmed, format.decimal);
        if (!found) return refused;
        if (found.currency !== undefined && format.isMixedCurrency) return own("currency");
        return "problem" in found ? own(found.problem) : { value: found.value };
      }
      case "date": {
        const found = readDay(trimmed.replace(midnight, ""), format.dateOrder);
        if (!found) return refused;
        return "problem" in found ? own(found.problem) : { value: found.day };
      }
      case "date-time": {
        const parts = splitDateTime(trimmed);
        const found = readDay(parts?.day ?? trimmed, format.dateOrder);
        if (found && "problem" in found) return own(found.problem);
        if (!found || parts?.time === undefined) return refused;
        const { time, zone } = parts;
        const inZone = `${found.day}T${time}${zone ?? "Z"}`;
        if (problemsWith(field, inZone).length > 0) return refused;
        if (zone !== undefined) return { value: inZone };
        if (timeZone === undefined) return own("zone");
        const settled = settleDateTime({ date: found.day, time, isSecond: false }, { timeZone });
        if (settled.value === null) return own("skippedTime");
        return settled.isRepeated ? own("unclearTime") : { value: settled.value };
      }
      case "boolean": {
        const answer = answers.get(foldChoice(trimmed));
        return answer === undefined ? refused : { value: answer };
      }
      case "choice": {
        const chosen = choose(trimmed);
        return chosen === undefined ? refused : { value: chosen };
      }
      case "choices": {
        const whole = choose(trimmed);
        const chosen = whole === undefined ? partsOf(trimmed).map(choose) : [whole];
        return chosen.length === 0 || chosen.includes(undefined)
          ? refused
          : { value: [...new Set(chosen)] };
      }
      case "url":
        return isSafeUrl(trimmed) ? { value: trimmed } : refused;
      default:
        return { value: text };
    }
  };

  return (given) => {
    const text = plainText(given);
    const isBlank = text.trim() === "";
    const reading: CellReading = isBlank ? { value: undefined } : convert(text);
    if ("problem" in reading) return reading;
    const value = isBlank ? undefined : settledValue(field, reading.value);
    const [found] = problemsWith(field, value);
    return found ? { problem: found.problem } : { value };
  };
};

export const readCell = (
  field: ImportField,
  text: string,
  { t = translateGroup(importTexts), ...options }: CellReaderOptions = {},
): { value: unknown } | { problem: string } => {
  const reading = createCellReader(field, { ...options, t })(text);
  return "problem" in reading ? { problem: describeCellProblem(reading.problem, t) } : reading;
};
