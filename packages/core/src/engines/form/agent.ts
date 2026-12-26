import type { ActionSpec, DataSpec } from "../../contract.ts";
import type { AppState, OfferedAction } from "../bridge/offers.ts";
import type { Field } from "./fields.ts";
import type { FormAgentAccess } from "./session.ts";
import { isLeftToPerson, optionsOf, problemsWith, settledValue } from "./values.ts";

const formats: Readonly<Record<string, string>> = {
  email: "An email address",
  url: "A full address, like https://example.com",
  date: "A date, as YYYY-MM-DD",
  "date-time": "A date and a time with its zone, like 2026-10-14T09:30:00Z",
  "date-range": "The first and the last day, both as YYYY-MM-DD",
  integer: "A whole number",
};

const dataOf = (field: Field): DataSpec => {
  const options = optionsOf(field);
  const holds = [
    field.label,
    field.detail,
    formats[field.type],
    field.type === "choices" && `Any of: ${options.map(({ value }) => value).join(", ")}`,
    field.required && "Required before it is sent",
  ]
    .filter(Boolean)
    .map((part) => `${part}`.replace(/\.$/, ""))
    .join(". ");
  switch (field.type) {
    case "number":
    case "integer":
      return { type: "number", holds };
    case "boolean":
      return { type: "boolean", holds };
    case "choice":
      return { type: "option", options: options.map(({ value }) => value), holds };
    case "choices":
      return { type: "list", of: "string", holds };
    case "date-range":
      return { type: "list", of: "string", most: 2, holds };
    case "list":
      return {
        type: "list",
        of: Object.fromEntries(field.fields.map((one) => [one.name, dataOf(one)])),
        ...(field.max !== undefined && { most: field.max }),
        holds: `${holds}. It replaces every entry, so send those that stay too`,
      };
    default:
      return { type: "string", holds };
  }
};

const words = (noun: string) =>
  noun
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .trim();

const toolNoun = (noun: string) =>
  noun
    .split(/[^A-Za-z0-9]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

export const formActions = (
  access: FormAgentAccess,
  { noun = "Form", title }: { noun?: string; title?: string },
): Record<string, OfferedAction> => {
  const fields = access.fields().filter((field) => !isLeftToPerson(field));
  const left = access.fields().filter(isLeftToPerson);
  const about = title ? `"${title}"` : `the ${words(noun)}`;
  const stateOf = (field: Field): AppState<unknown> => ({
    key: `${toolNoun(noun)}.${field.name}`,
    label: field.label,
    read: () => access.value(field.name),
    write: (value) => access.write(field.name, value),
    text: (value) => access.text(field, value),
  });
  const read = {
    summary: `Read the answers so far in ${about}, what is wrong or missing and what is not saved`,
    inputs: {},
    effect: "read",
  } as const satisfies ActionSpec;
  const fill: ActionSpec = {
    summary: `Fill in answers in ${about}. Answers that are left out stay as they are`,
    inputs: Object.fromEntries(fields.map((field) => [field.name, dataOf(field)])),
    effect: "change",
  };
  const send = {
    summary: `Send ${about}`,
    inputs: {},
    effect: "consequential",
  } as const satisfies ActionSpec;
  return {
    [`read${toolNoun(noun)}`]: {
      spec: read,
      run: () => {
        const { changed, status, steps, step } = access.state();
        return {
          answers: Object.fromEntries(
            fields.flatMap(({ name }) => {
              const value = access.value(name);
              return value === undefined ? [] : [[name, value] as const];
            }),
          ),
          problems: access.problems(),
          unsaved: changed,
          status,
          ...(steps.length > 0 && { step: steps[step]!.label }),
          ...(left.length > 0 && { onlyThePersonFills: left.map(({ label }) => label) }),
        };
      },
    },
    [`fill${toolNoun(noun)}`]: {
      spec: fill,
      run: async (inputs, { change }) => {
        const given = fields.filter(({ name }) => Object.hasOwn(inputs, name));
        const wrong = given.flatMap((field) => {
          const value = settledValue(field, inputs[field.name]);
          return value === undefined
            ? []
            : problemsWith(field, value).map(
                ({ path, problem }) => `${path}: ${access.describe(problem)}`,
              );
        });
        if (wrong.length > 0) throw new Error(`Nothing was filled in. ${wrong.join(". ")}`);
        const refused: string[] = [];
        for (const field of given) {
          const reason = access.busy(field.name);
          if (reason === undefined)
            await change(stateOf(field), settledValue(field, inputs[field.name]));
          else refused.push(reason);
        }
        return { problems: access.problems(), ...(refused.length > 0 && { refused }) };
      },
    },
    ...(!access.savesOnChange() && {
      [`send${toolNoun(noun)}`]: { spec: send, run: access.send },
    }),
  };
};
