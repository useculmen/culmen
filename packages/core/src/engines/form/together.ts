import { sameValue } from "../../same-value.ts";
import {
  changedFields,
  createPresence,
  type RecordPatch,
  type SharedPeople,
} from "../together/index.ts";
import type { Field, FormStartOf } from "./fields.ts";
import { ownValue, settledValue, valuesOf, type Values } from "./values.ts";

export interface FormPlace {
  field: string;
}

export type FormRecord<F extends readonly Field[] = readonly Field[]> = FormStartOf<F> & {
  id: string;
};

const holdsPassword = (field: Field): boolean =>
  field.type === "password" || (field.type === "list" && field.fields.some(holdsPassword));

const answerOf = (field: Field, values: unknown) => {
  const value = settledValue(field, ownValue(values, field.name));
  return value === undefined && field.type === "text" ? "" : value;
};

export const shareForm = <const F extends readonly Field[]>(fields: F) => {
  const shared = fields.filter((field) => !holdsPassword(field));
  const changed = (now: Values, values: Values) =>
    shared.flatMap((field) => {
      const answer = answerOf(field, values);
      return sameValue(answerOf(field, now), answer) ? [] : ([[field.name, answer]] as const);
    });
  return {
    textFields: shared.flatMap(({ type, name }) =>
      type === "text" ? [name] : [],
    ) as (keyof FormRecord<F> & string)[],
    start: (id: string, values: FormStartOf<F> = {}): RecordPatch<FormRecord<F>> => ({
      type: "added",
      id,
      after: { ...valuesOf(shared, (_, field) => answerOf(field, values)), id } as FormRecord<F>,
    }),
    patches: (now: FormRecord<F>, values: FormStartOf<F>): RecordPatch<FormRecord<F>>[] => {
      const next: Record<string, unknown> = { ...now };
      for (const [name, answer] of changed(now, values))
        if (answer === undefined) delete next[name];
        else next[name] = answer;
      const patch = changedFields(now, next as FormRecord<F>);
      return patch ? [patch] : [];
    },
  };
};

export const createFormPresence = (
  people: SharedPeople<FormPlace>,
  fieldAt: (id: string) => string | undefined,
) =>
  createPresence(people, {
    keyOf: ({ field }) => field,
    placeAt: (field) => ({ field }),
    keyAt: (element) => {
      let found: string | undefined;
      for (let at: Element | null = element; at; at = at.parentElement)
        found = fieldAt(at.id) ?? found;
      return found;
    },
  });
