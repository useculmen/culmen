import type { QuestionOption } from "../../agent-progress.ts";
import { formMessages } from "../../messages/form.ts";
import { requestFormMessages } from "../../messages/request-form.ts";
import {
  describeFormProblem,
  formInputValue,
  formProblem,
  type FormField,
  type FormProblem,
  type FormValue,
} from "../../request-form.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { Field, FieldOption, FieldProblemName, RowField } from "./fields.ts";

export const formTexts = { ...requestFormMessages, ...formMessages } as const;

export type FormTranslate = TranslateGroup<typeof formTexts>;

type FormTextProblem = Extract<keyof typeof formMessages, `form.problem.${string}`>;

export interface FieldProblem extends Omit<FormProblem, "message"> {
  message: FormProblem["message"] | FormTextProblem;
}

export interface FormError {
  field?: string;
  message: string;
}

export interface FoundProblem {
  path: string;
  problem: FieldProblem;
}

export type Values = Readonly<Record<string, unknown>>;

export const describeProblem = (problem: FieldProblem, t: FormTranslate): string =>
  problem.message.startsWith("form.")
    ? (problem.text ?? t(problem.message as "form.problem.fewRows", { count: problem.limit ?? 0 }))
    : describeFormProblem(problem as FormProblem, t as Parameters<typeof describeFormProblem>[1]);

export const toOption = (option: FieldOption): Readonly<QuestionOption> =>
  typeof option === "string" ? { value: option, label: option } : option;

export const optionsOf = (field: Field): readonly Readonly<QuestionOption>[] =>
  "options" in field ? field.options.map(toOption) : [];

export const withKnownOptions = <One extends Field>(
  field: One,
  known: ReadonlyMap<string, ReadonlySet<string>>,
  path: string = field.name,
): One => {
  if (field.type === "list")
    return {
      ...field,
      fields: field.fields.map((one) => withKnownOptions(one, known, `${path}.${one.name}`)),
    };
  const values = known.get(path);
  return values && "options" in field
    ? { ...field, options: [...field.options, ...values] }
    : field;
};

export const unofferedIn = (
  field: Field,
  value: unknown,
  path = field.name,
): readonly (readonly [path: string, value: string])[] => {
  if (field.type === "list")
    return (Array.isArray(value) ? value : []).flatMap((row: unknown) =>
      field.fields.flatMap((one) =>
        unofferedIn(one, ownValue(row, one.name), `${path}.${one.name}`),
      ),
    );
  if (!("options" in field)) return [];
  const offered = new Set(optionsOf(field).map((option) => option.value));
  return [value]
    .flat()
    .filter((one) => typeof one === "string" && one !== "" && !offered.has(one))
    .map((one) => [path, one as string]);
};

const isBlank = (text: string) => text.trim() === "";

const inOfferedOrder = (field: Field, chosen: readonly unknown[]) => {
  const offered = optionsOf(field).map(({ value }) => value);
  const place = (value: unknown) => {
    const at = offered.indexOf(value as string);
    return at === -1 ? offered.length : at;
  };
  return chosen.toSorted((a, b) => place(a) - place(b));
};

export const valuesOf = (
  fields: readonly Field[],
  read: (name: string, field: Field) => unknown,
): Values =>
  Object.fromEntries(
    fields.flatMap((field) => {
      const value = read(field.name, field);
      return value === undefined ? [] : [[field.name, value] as const];
    }),
  );

export const ownValue = (values: unknown, name: string): unknown =>
  typeof values === "object" && values !== null && Object.hasOwn(values, name)
    ? values[name as keyof typeof values]
    : undefined;

export const settledValue = (field: Field, value: unknown): unknown => {
  if (field.type === "boolean") return value ?? false;
  if (value === undefined || value === null || value === "") return undefined;
  if (Array.isArray(value) && value.length === 0) return undefined;
  switch (field.type) {
    case "text":
    case "date":
    case "date-time":
      return typeof value === "string" && isBlank(value) ? undefined : value;
    case "email":
    case "url":
      return typeof value === "string" ? value.trim() || undefined : value;
    case "choices":
      return Array.isArray(value) ? inOfferedOrder(field, value) : value;
    case "date-range":
      return Array.isArray(value) && value.every((day) => (day ?? "") === "") ? undefined : value;
    case "list":
      return Array.isArray(value)
        ? value.map((row: unknown) =>
            valuesOf(field.fields, (name, one) => settledValue(one, ownValue(row, name))),
          )
        : value;
    default:
      return value;
  }
};

const problemOf = (
  field: Field,
  name: FieldProblemName,
  message: FieldProblem["message"],
  value: unknown,
  limit?: number,
): FieldProblem => {
  const text =
    (value === undefined ? field.problems?.missing : undefined) ?? field.problems?.[name];
  return {
    message,
    ...(limit !== undefined && { limit }),
    ...(text !== undefined && { text }),
  };
};

const rangeProblem = (field: Field, value: unknown) => {
  if (value === undefined && !field.required) return undefined;
  const day: FormField = { name: field.name, label: field.label, type: "date", required: true };
  const isWhole =
    Array.isArray(value) && value.length === 2 && value.every((one) => !formProblem(day, one));
  if (!isWhole) return problemOf(field, "range", "form.problem.range", value);
  return value[1] < value[0] ? problemOf(field, "order", "form.problem.order", value) : undefined;
};

const plainField = (field: Exclude<Field, { type: "list" }>): FormField => {
  const { name, label, type, required = false, problems } = field;
  const { min, max, pattern } = field as { min?: number; max?: number; pattern?: string };
  return {
    name,
    label,
    type: type === "password" ? "text" : (type as FormField["type"]),
    required,
    options: optionsOf(field),
    ...(min !== undefined && { min }),
    ...(max !== undefined && { max }),
    ...(pattern !== undefined && { pattern }),
    ...(problems && { problems }),
  };
};

export const problemsWith = (field: Field, value: unknown, path = field.name): FoundProblem[] => {
  const only = (problem: FieldProblem | undefined) => (problem ? [{ path, problem }] : []);
  if (field.type === "date-range") return only(rangeProblem(field, value));
  if (field.type === "custom")
    return only(
      value === undefined && field.required
        ? problemOf(field, "missing", "requestForm.problem.missing", value)
        : undefined,
    );
  if (field.type !== "list") return only(formProblem(plainField(field), value as FormValue));
  if (value === undefined && !field.required) return [];
  if (value !== undefined && !Array.isArray(value))
    return only(problemOf(field, "missing", "form.problem.fewRows", undefined, 1));
  const rows: readonly unknown[] = value ?? [];
  const least = Math.max(field.min ?? 0, field.required ? 1 : 0);
  const count =
    rows.length < least
      ? problemOf(field, "tooFew", "form.problem.fewRows", value, least)
      : field.max !== undefined && rows.length > field.max
        ? problemOf(field, "tooMany", "form.problem.manyRows", value, field.max)
        : undefined;
  return [
    ...only(count),
    ...rows.flatMap((row, index) =>
      field.fields.flatMap((one) =>
        problemsWith(one, ownValue(row, one.name), `${path}.${index}.${one.name}`),
      ),
    ),
  ];
};

const refusedAs: Partial<Record<string, FieldProblemName>> = {
  "date-range": "range",
  text: "pattern",
  password: "pattern",
  custom: "pattern",
  list: "pattern",
  boolean: "choose",
  choice: "choose",
  choices: "choose",
};

export const refusedProblem = (field: Field, refusal: string | undefined): FieldProblem => {
  const name = refusedAs[field.type as string] ?? (field.type as "number");
  const problem = problemOf(
    field,
    name,
    name === "range" ? "form.problem.range" : `requestForm.problem.${name as "number"}`,
    null,
  );
  return refusal === undefined || problem.text !== undefined
    ? problem
    : { ...problem, text: refusal };
};

export const inputNamesOf = (field: Field, path: string): readonly string[] =>
  field.type === "date-range" ? [`${path}.start`, `${path}.end`] : [path];

export const textOf = (field: Field, value: unknown): string => {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return field.type === "date-time"
    ? (formInputValue({ name: field.name, label: field.label, type: field.type, value }) ?? "")
    : String(value);
};

export const typedValue = (field: Field, text: string, held?: unknown): unknown => {
  if (field.type === "password") return text;
  if (field.type === "number" || field.type === "integer")
    return isBlank(text) ? undefined : Number(text);
  if (field.type !== "date-time" || isBlank(text)) return text;
  if (held !== undefined && text === textOf(field, held)) return held;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? text : date.toISOString();
};

const noChoices: readonly string[] = [];

export const shownValue = (field: Field, value: unknown): unknown => {
  switch (field.type) {
    case "text":
    case "email":
    case "url":
    case "password":
      return value ?? "";
    case "boolean":
      return value ?? false;
    case "choices":
      return value ?? noChoices;
    case "custom":
    case "list":
      return value;
    default:
      return value === undefined || value === "" ? null : value;
  }
};

export const isLeftToPerson = (field: Field): boolean =>
  field.type === "password" ||
  field.type === "custom" ||
  (field.type === "list" && field.fields.some((one: RowField) => isLeftToPerson(one)));
