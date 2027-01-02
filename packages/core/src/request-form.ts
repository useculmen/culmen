import type { QuestionOption } from "./agent-progress.ts";
import type { TranslateGroup } from "./translate.ts";
import type { requestFormMessages } from "./messages/request-form.ts";

export const formFieldTypes = [
  "text",
  "email",
  "url",
  "date",
  "date-time",
  "number",
  "integer",
  "boolean",
  "choice",
  "choices",
] as const;

export type FormFieldType = (typeof formFieldTypes)[number];

export type FormValue = string | number | boolean | readonly string[];

export type FormValues = Readonly<Record<string, FormValue>>;

export interface FormField {
  name: string;
  label: string;
  type: FormFieldType;
  description?: string;
  required?: boolean;
  options?: readonly QuestionOption[];
  min?: number;
  max?: number;
  pattern?: string;
  value?: FormValue;
  problems?: Partial<Record<FormProblemName, string>>;
}

type FormMessage = Extract<keyof typeof requestFormMessages, `requestForm.problem.${string}`>;

export type FormProblemName = FormMessage extends `requestForm.problem.${infer Name}`
  ? Name
  : never;

export interface FormProblem {
  message: FormMessage;
  limit?: number;
  text?: string;
}

const isDay = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const formats: Partial<Record<FormFieldType, (value: string) => boolean>> = {
  email: (value) => /^[^\s@]+@[^\s@]+$/.test(value),
  url: (value) => URL.canParse(value),
  date: isDay,
  "date-time": (value) =>
    isDay(value.slice(0, 10)) &&
    /^.{10}T.+(?:Z|[+-]\d{2}:\d{2})$/i.test(value) &&
    !Number.isNaN(Date.parse(value)),
};

const outside = (
  { min = -Infinity, max = Infinity }: Pick<FormField, "min" | "max">,
  size: number,
  low: FormProblem["message"],
  high: FormProblem["message"],
): FormProblem | undefined =>
  size < min
    ? { message: low, limit: min }
    : size > max
      ? { message: high, limit: max }
      : undefined;

const safeRange = ({ min = -Infinity, max = Infinity }: FormField) => ({
  min: Math.max(min, Number.MIN_SAFE_INTEGER),
  max: Math.min(max, Number.MAX_SAFE_INTEGER),
});

const isOffered = ({ options = [] }: FormField, value: unknown) =>
  options.some((option) => option.value === value);

const problemIn = (field: FormField, value: FormValue | undefined): FormProblem | undefined => {
  const { type, required } = field;
  if (type === "choices") {
    if (value === undefined)
      return required ? { message: "requestForm.problem.choose" } : undefined;
    if (
      !Array.isArray(value) ||
      new Set(value).size !== value.length ||
      !value.every((one) => isOffered(field, one))
    )
      return { message: "requestForm.problem.choose" };
    return outside(
      field,
      value.length,
      "requestForm.problem.tooFew",
      "requestForm.problem.tooMany",
    );
  }
  if (type === "choice")
    return (value === undefined ? !required : isOffered(field, value))
      ? undefined
      : { message: "requestForm.problem.choose" };
  if (value === undefined) return required ? { message: "requestForm.problem.missing" } : undefined;
  if (type === "boolean")
    return typeof value === "boolean" ? undefined : { message: "requestForm.problem.choose" };
  if (type === "number" || type === "integer") {
    if (typeof value !== "number" || !Number.isFinite(value))
      return { message: "requestForm.problem.number" };
    if (type === "integer" && !Number.isInteger(value))
      return { message: "requestForm.problem.integer" };
    return outside(
      type === "integer" ? safeRange(field) : field,
      value,
      "requestForm.problem.tooSmall",
      "requestForm.problem.tooLarge",
    );
  }
  if (typeof value !== "string") return { message: "requestForm.problem.missing" };
  if (formats[type]?.(value) === false) return { message: `requestForm.problem.${type as "url"}` };
  const wrongLength = outside(
    field,
    [...value].length,
    "requestForm.problem.tooShort",
    "requestForm.problem.tooLong",
  );
  if (wrongLength) return wrongLength;
  return field.pattern === undefined || new RegExp(field.pattern, "u").test(value)
    ? undefined
    : { message: "requestForm.problem.pattern" };
};

export const formProblem = (
  field: FormField,
  value: FormValue | undefined,
): FormProblem | undefined => {
  const problem = problemIn(field, value);
  if (!problem || !field.problems) return problem;
  const name = problem.message.slice("requestForm.problem.".length) as FormProblemName;
  const text = (value === undefined ? field.problems.missing : undefined) ?? field.problems[name];
  return text === undefined ? problem : { ...problem, text };
};

export const formProblems = (
  fields: readonly FormField[],
  values: FormValues,
): ReadonlyMap<string, FormProblem> =>
  new Map(
    fields.flatMap((field) => {
      const value = Object.hasOwn(values, field.name) ? values[field.name] : undefined;
      const problem = formProblem(field, value);
      return problem ? [[field.name, problem] as const] : [];
    }),
  );

export const isFormAnswer = (fields: readonly FormField[], values: FormValues): boolean =>
  Object.keys(values).every((name) => fields.some((field) => field.name === name)) &&
  formProblems(fields, values).size === 0;

export const describeFormProblem = (
  { message, limit = 0, text }: FormProblem,
  t: TranslateGroup<typeof requestFormMessages>,
): string => text ?? t(message as "requestForm.problem.tooFew", { count: limit });

const localTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export const formInputValue = ({ type, value }: FormField): string | undefined => {
  if (value === undefined || typeof value === "object" || typeof value === "boolean")
    return undefined;
  return type === "date-time" ? localTime(String(value)) : String(value);
};

export const formInputName = (index: number) => `field-${index}`;

export const formChoice = ({ options = [] }: FormField, value: unknown): string | undefined => {
  const index = options.findIndex((option) => option.value === value);
  return index === -1 ? undefined : String(index);
};

const typedValue = (field: FormField, typed: string): FormValue | undefined => {
  const { type, value } = field;
  if (typed.trim() === "") {
    const isCleared = type === "text" && typeof value === "string" && !field.required;
    return isCleared && !formProblem(field, "") ? "" : undefined;
  }
  if (type === "number" || type === "integer") return Number(typed);
  if (type === "email" || type === "url") return typed.trim();
  if (type !== "date-time") return typed;
  if (typed === formInputValue(field)) return value;
  const date = new Date(typed);
  return Number.isNaN(date.getTime()) ? typed : date.toISOString();
};

const chosenValues = (field: FormField, chosen: readonly string[]) => {
  const values = chosen.flatMap((index) =>
    index === "" ? [] : (field.options?.[Number(index)]?.value ?? []),
  );
  if (field.type === "choice") return values[0];
  const isAnswer = values.length > 0 || field.required || (field.value !== undefined && !field.min);
  return isAnswer ? values : undefined;
};

export const formValues = (fields: readonly FormField[], data: FormData): FormValues =>
  Object.fromEntries(
    fields.flatMap((field, index) => {
      const { name, type } = field;
      const input = formInputName(index);
      if (type === "boolean") return [[name, data.has(input)] as const];
      const given = data.getAll(input).filter((entry) => typeof entry === "string");
      const value =
        type === "choice" || type === "choices"
          ? chosenValues(field, given)
          : typedValue(field, given[0] ?? "");
      return value === undefined ? [] : [[name, value] as const];
    }),
  );
