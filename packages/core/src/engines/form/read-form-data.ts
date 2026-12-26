import { translateGroup } from "../../translate.ts";
import { isLocal, readTime } from "../time/calendar.ts";
import type { Field, FormValuesOf, SaveError } from "./fields.ts";
import {
  describeProblem,
  formTexts,
  inputNamesOf,
  ownValue,
  problemsWith,
  settledValue,
  typedValue,
  valuesOf,
  type FormError,
  type FormTranslate,
} from "./values.ts";

export type FormEntries = ReadonlyMap<string, readonly FormDataEntryValue[]>;

export const formEntries = (data: FormData): FormEntries => {
  const entries = new Map<string, FormDataEntryValue[]>();
  for (const [name, value] of data) {
    const known = entries.get(name);
    if (known) known.push(value);
    else entries.set(name, [value]);
  }
  return entries;
};

const textsAt = (entries: FormEntries, name: string) =>
  (entries.get(name) ?? []).filter((entry) => typeof entry === "string");

export const enteredText = (entries: FormEntries, path: string): string | undefined =>
  textsAt(entries, path)[0]?.replaceAll(/\r\n?/g, "\n");

export const enteredValue = (field: Field, entries: FormEntries, path: string): unknown => {
  switch (field.type) {
    case "boolean":
      return entries.has(path);
    case "choices":
      return textsAt(entries, path).filter((value) => value !== "");
    case "date-range":
      return inputNamesOf(field, path).map((name) => textsAt(entries, name)[0] ?? "");
    case "custom":
      return (entries.get(path) ?? []).filter((entry) =>
        typeof entry === "string" ? entry !== "" : entry.size > 0 || entry.name !== "",
      );
    case "list": {
      const start = `${path}.`;
      const rows = new Set<number>();
      for (const name of entries.keys()) {
        if (!name.startsWith(start)) continue;
        const index = /^\d+(?=\.)/.exec(name.slice(start.length));
        if (index) rows.add(Number(index[0]));
      }
      return [...rows]
        .toSorted((a, b) => a - b)
        .map((row) =>
          valuesOf(field.fields, (name, one) =>
            enteredValue(one, entries, `${start}${row}.${name}`),
          ),
        );
    }
    default: {
      const text = enteredText(entries, path);
      return text === undefined || field.type === "date-time" ? text : typedValue(field, text);
    }
  }
};

const inZone = (field: Field, value: unknown, timeZone: string | undefined): unknown => {
  if (field.type === "list" && Array.isArray(value))
    return value.map((row: Record<string, unknown>) =>
      valuesOf(field.fields, (name, one) => inZone(one, ownValue(row, name), timeZone)),
    );
  if (field.type !== "date-time" || typeof value !== "string") return value;
  if (timeZone === undefined || !isLocal(value)) return value;
  const time = readTime(value, { timeZone });
  return time === undefined ? value : new Date(time).toISOString();
};

export interface ReadFormDataOptions {
  locale?: string | undefined;
  timeZone?: string | undefined;
  t?: FormTranslate | undefined;
}

export type ReadFormData<F> =
  | { values: FormValuesOf<F>; problems: null }
  | { values: Partial<FormValuesOf<F>>; problems: readonly SaveError<F>[] };

export const readFormData = <const F extends readonly Field[]>(
  fields: F,
  data: FormData,
  { locale, timeZone, t = translateGroup(formTexts, locale) }: ReadFormDataOptions = {},
): ReadFormData<F> => {
  const entries = formEntries(data);
  const values = valuesOf(fields, (name, field) =>
    settledValue(field, inZone(field, enteredValue(field, entries, name), timeZone)),
  );
  const problems = fields.flatMap((field) =>
    problemsWith(field, Object.hasOwn(values, field.name) ? values[field.name] : undefined).map(
      ({ path, problem }): FormError => ({ field: path, message: describeProblem(problem, t) }),
    ),
  );
  return { values, problems: problems.length > 0 ? problems : null } as ReadFormData<F>;
};
