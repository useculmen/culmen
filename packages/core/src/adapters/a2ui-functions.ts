import type { A2uiFunctionSpec } from "./a2ui-catalog.ts";
import { matchesA2uiPattern } from "./a2ui-pattern.ts";
import { A2uiProblem, toA2uiBoolean } from "./a2ui-values.ts";

export type A2uiFunction = {
  readonly run: (args: Readonly<Record<string, unknown>>) => unknown;
  readonly fillsTemplate?: true;
} & Pick<A2uiFunctionSpec, "allowedCallers" | "requiresUserActivation">;

export type A2uiFunctions = Readonly<Record<string, A2uiFunction>>;

const numeric = (value: unknown) =>
  typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : NaN;

const crossed = (value: number, { min, max }: Readonly<Record<string, unknown>>) =>
  Number.isNaN(value) ||
  (typeof min === "number" && value < min) ||
  (typeof max === "number" && value > max);

const result = (valid: boolean) => ({ valid });

const textOf = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : "";

const booleans = (values: unknown) => (Array.isArray(values) ? values : []).map(toA2uiBoolean);

const format = (value: unknown, options: Intl.NumberFormatOptions) => {
  const number = numeric(value);
  if (!Number.isFinite(number)) return "";
  try {
    return new Intl.NumberFormat(undefined, options).format(number);
  } catch {
    return "";
  }
};

const digits = (decimals: unknown) =>
  typeof decimals === "number" && decimals >= 0 && decimals <= 20
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : {};

const pad = (value: number, length: number) => String(value).padStart(length, "0");

const dateName = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(date);

const dateParts: Readonly<Record<string, (date: Date) => string>> = {
  yyyy: (date) => String(date.getFullYear()),
  yy: (date) => pad(date.getFullYear() % 100, 2),
  MMMM: (date) => dateName(date, { month: "long" }),
  MMM: (date) => dateName(date, { month: "short" }),
  MM: (date) => pad(date.getMonth() + 1, 2),
  M: (date) => String(date.getMonth() + 1),
  dd: (date) => pad(date.getDate(), 2),
  d: (date) => String(date.getDate()),
  EEEE: (date) => dateName(date, { weekday: "long" }),
  E: (date) => dateName(date, { weekday: "short" }),
  HH: (date) => pad(date.getHours(), 2),
  H: (date) => String(date.getHours()),
  hh: (date) => pad(date.getHours() % 12 || 12, 2),
  h: (date) => String(date.getHours() % 12 || 12),
  mm: (date) => pad(date.getMinutes(), 2),
  ss: (date) => pad(date.getSeconds(), 2),
  a: (date) => (date.getHours() < 12 ? "AM" : "PM"),
};

const formatDate = (value: unknown, pattern: unknown) => {
  const local =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value;
  const date =
    typeof local === "string" || typeof local === "number" ? new Date(local) : new Date(NaN);
  if (typeof pattern !== "string" || Number.isNaN(date.getTime())) return "";
  return pattern.replace(
    /'([^']*)'|yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|E{1,3}|HH|H|hh|h|mm|ss|a/g,
    (token, literal: string | undefined) =>
      literal ?? dateParts[token.startsWith("E") && token !== "EEEE" ? "E" : token]!(date),
  );
};

const linkSchemes = new Set(["http:", "https:", "mailto:", "tel:"]);

const openUrl = ({ url }: Readonly<Record<string, unknown>>) => {
  if (typeof window === "undefined") return;
  const target = new URL(textOf(url).trim(), window.location.href);
  if (!linkSchemes.has(target.protocol))
    throw new A2uiProblem("Only web, mail and phone links open.");
  window.open(target.href, "_blank", "noopener,noreferrer");
};

export const a2uiBasicFunctions: A2uiFunctions = {
  required: {
    run: ({ value }) =>
      result(
        value !== null &&
          value !== undefined &&
          value !== "" &&
          !(Array.isArray(value) && value.length === 0),
      ),
  },
  regex: { run: ({ value, pattern }) => result(matchesA2uiPattern(textOf(value), pattern)) },
  length: {
    run: (args) => {
      const { value } = args;
      return result(
        !crossed(typeof value === "string" || Array.isArray(value) ? value.length : 0, args),
      );
    },
  },
  numeric: { run: (args) => result(!crossed(numeric(args["value"]), args)) },
  email: {
    run: ({ value }) => result(/^[\w.%+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(textOf(value))),
  },
  and: {
    run: ({ values }) => booleans(values).length > 0 && booleans(values).every(Boolean),
  },
  or: { run: ({ values }) => booleans(values).some(Boolean) },
  not: { run: ({ value }) => !toA2uiBoolean(value) },
  formatString: { run: ({ value }) => value, fillsTemplate: true },
  formatNumber: {
    run: ({ value, decimals, grouping }) =>
      format(value, { ...digits(decimals), useGrouping: grouping !== false }),
  },
  formatCurrency: {
    run: ({ value, currency, decimals, grouping }) =>
      format(value, {
        style: "currency",
        currency: textOf(currency).toUpperCase(),
        ...digits(decimals),
        useGrouping: grouping !== false,
      }),
  },
  formatDate: { run: (args) => formatDate(args["value"], args["format"]) },
  pluralize: {
    run: (forms) => {
      const count = numeric(forms["value"]);
      const exact = ["zero", "one", "two"][count];
      const category =
        exact !== undefined && forms[exact] !== undefined
          ? exact
          : Number.isFinite(count)
            ? new Intl.PluralRules().select(count)
            : "other";
      return textOf(forms[category] ?? forms["other"]);
    },
  },
  openUrl: { run: openUrl, requiresUserActivation: true },
};
