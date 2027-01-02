import { pickedDateFormat } from "../../date-format.ts";
import { wordEdits } from "../../diff-words.ts";
import { sameValue } from "../../same-value.ts";
import { translateGroup } from "../../translate.ts";
import { fieldText } from "../form/field-text.ts";
import type { Field } from "../form/fields.ts";
import { formTexts, settledValue } from "../form/values.ts";
import type { HistoryChange } from "./entry.ts";

export interface ChangePart {
  kind: "same" | "removed" | "added";
  text: string;
}

export interface ChangeSides {
  before: string;
  after: string;
}

export type ChangeText = { field: string; label: string } & (
  | { kind: "unknown" }
  | ({ kind: "values" | "items"; folded?: ChangeSides } & ChangeSides)
  | { kind: "words"; parts: readonly ChangePart[]; folded?: readonly ChangePart[] }
);

export type HistoryFields = readonly Field[] | undefined;

const longestLine = 80;
const longestMarked = 2000;
const around = 24;
const mostEdits = 3;
const leastKept = 0.2;

const fieldOf = ({ field: name }: Pick<HistoryChange, "field">, fields: HistoryFields) =>
  fields?.find((field) => field.name === name);

export const labelOf = (change: HistoryChange, fields?: HistoryFields): string =>
  change.label ?? fieldOf(change, fields)?.label ?? change.field;

export const isSecretChange = (change: HistoryChange, fields?: HistoryFields): boolean =>
  change.isSecret === true || fieldOf(change, fields)?.type === "password";

export const isUnknownChange = (change: HistoryChange, fields?: HistoryFields): boolean =>
  isSecretChange(change, fields) || (change.before === undefined && change.after === undefined);

const isBlank = (value: unknown, field?: Field): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0) ||
  (field !== undefined && settledValue(field, value) === undefined);

export const showsNothing = (change: HistoryChange, fields?: HistoryFields): boolean => {
  if (isUnknownChange(change, fields)) return false;
  const field = fieldOf(change, fields);
  return (
    sameValue(change.before, change.after) ||
    (isBlank(change.before, field) && isBlank(change.after, field))
  );
};

const plainField = (change: HistoryChange, value: unknown): Field => ({
  name: change.field,
  label: change.field,
  type: typeof value === "boolean" ? "boolean" : "custom",
});

export const valueText = (
  change: HistoryChange,
  value: unknown,
  fields?: HistoryFields,
  locale?: string,
  timeZone?: string,
): string => {
  const field = fieldOf(change, fields);
  if (isBlank(value, field)) return "";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    if (field?.type !== "date-time")
      return pickedDateFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(value);
  }
  return fieldText(
    field ?? plainField(change, value),
    value instanceof Date ? value.toISOString() : value,
    locale,
    translateGroup(formTexts, locale),
    timeZone,
  );
};

const isWhole = (text: string) => text.length <= longestLine;

const cutEnd = (text: string, length: number) => {
  if (text.length <= length) return text;
  const start = text.slice(0, length).replace(/[\uD800-\uDBFF]$/, "");
  return `${start.replace(/(?<=\S)\s+\S*$/, "")}…`;
};

const cutStart = (text: string, length: number) => {
  if (text.length <= length) return text;
  const end = text.slice(-length).replace(/^[\uDC00-\uDFFF]/, "");
  return `…${end.replace(/^\S*\s+(?=\S)/, "")}`;
};

export const shortText = (text: string): string => cutEnd(text, longestLine);

const sharedStart = (before: string, after: string) => {
  const shorter = Math.min(before.length, after.length);
  let at = 0;
  while (at < shorter && before[at] === after[at]) at++;
  return before.slice(0, at).search(/\S*$/);
};

const sharedEnd = (before: string, after: string, start: number) => {
  const shorter = Math.min(before.length, after.length) - start;
  let count = 0;
  while (count < shorter && before.at(-1 - count) === after.at(-1 - count)) count++;
  return count === 0 ? 0 : count - /^\S*/.exec(before.slice(-count))![0].length;
};

const markWords = (before: string, after: string): ChangePart[] => {
  const start = sharedStart(before, after);
  const end = sharedEnd(before, after, start);
  const old = before.slice(start, before.length - end);
  const next = after.slice(start, after.length - end);
  const parts: ChangePart[] = [{ kind: "same", text: before.slice(0, start) }];
  let at = 0;
  for (const edit of wordEdits(old, next)) {
    parts.push(
      { kind: "same", text: old.slice(at, edit.old[0]) },
      { kind: "removed", text: old.slice(...edit.old) },
      { kind: "added", text: next.slice(...edit.new) },
    );
    at = edit.old[1];
  }
  parts.push({ kind: "same", text: old.slice(at) + before.slice(before.length - end) });
  const joined: ChangePart[] = [];
  for (const part of parts) {
    const last = joined.at(-1);
    if (part.text === "") continue;
    if (last?.kind === part.kind) last.text += part.text;
    else joined.push({ ...part });
  }
  return joined;
};

const foldParts = (parts: readonly ChangePart[]): readonly ChangePart[] => {
  const folded: ChangePart[] = [];
  let edits = 0;
  for (const [index, { kind, text }] of parts.entries()) {
    const isFirst = index === 0;
    const isLast = index === parts.length - 1;
    if (kind !== "same") {
      folded.push({ kind, text: cutEnd(text, longestLine) });
      continue;
    }
    if (!isFirst) edits += 1;
    const isEnd = isLast || edits === mostEdits;
    if (isFirst) folded.push({ kind, text: cutStart(text, around) });
    else if (isEnd) folded.push({ kind, text: cutEnd(text, around) });
    else if (text.length <= around * 2) folded.push({ kind, text });
    else folded.push({ kind, text: `${cutEnd(text, around)} ${cutStart(text, around).slice(1)}` });
    if (isEnd && edits > 0) break;
  }
  return folded;
};

const keptShare = (parts: readonly ChangePart[], before: string, after: string) => {
  const kept = parts
    .filter(({ kind }) => kind === "same")
    .reduce((sum, { text }) => sum + text.trim().length, 0);
  return (2 * kept) / (before.length + after.length);
};

const longValues = (before: string, after: string): ChangeSides => {
  const start = sharedStart(before, after);
  const from = (text: string) =>
    start > around ? `…${cutEnd(text.slice(start), longestLine)}` : cutEnd(text, longestLine);
  return { before: from(before), after: from(after) };
};

const listed = (texts: readonly string[], locale: string | undefined) =>
  new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(texts);

const without = (texts: readonly string[], others: readonly string[]) => {
  const left = [...others];
  return texts.filter((text) => {
    const at = left.indexOf(text);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
};

const isList = (field: Field | undefined, before: unknown, after: unknown) =>
  field === undefined ||
  field.type === "custom" ||
  field.type === "choices" ||
  field.type === "list"
    ? [before, after].every((side) => Array.isArray(side) || isBlank(side)) &&
      [before, after].some(Array.isArray)
    : false;

const sameLook = (before: string, after: string) =>
  before.replaceAll(/\s+/g, " ").trim() === after.replaceAll(/\s+/g, " ").trim();

export const changeText = (
  change: HistoryChange,
  fields?: HistoryFields,
  locale?: string,
  timeZone?: string,
): ChangeText => {
  const named = { field: change.field, label: labelOf(change, fields) };
  const unknown = { ...named, kind: "unknown" } as const;
  if (isUnknownChange(change, fields)) return unknown;
  const textOf = (value: unknown) => valueText(change, value, fields, locale, timeZone);
  const field = fieldOf(change, fields);
  if (isList(field, change.before, change.after)) {
    const texts = (side: unknown) =>
      Array.isArray(side) ? side.map((one: unknown) => textOf([one])) : [];
    const old = texts(change.before);
    const next = texts(change.after);
    const sides = {
      before: listed(without(old, next), locale),
      after: listed(without(next, old), locale),
    };
    if ([...old, ...next].includes("")) return unknown;
    if (sides.before || sides.after)
      return {
        ...named,
        kind: "items",
        ...sides,
        ...(!(isWhole(sides.before) && isWhole(sides.after)) && {
          folded: { before: shortText(sides.before), after: shortText(sides.after) },
        }),
      };
  }
  const before = textOf(change.before);
  const after = textOf(change.after);
  const lostText =
    (before === "" && !isBlank(change.before, field)) ||
    (after === "" && !isBlank(change.after, field));
  if (lostText || sameLook(before, after)) return unknown;
  if (isWhole(before) && isWhole(after)) return { ...named, kind: "values", before, after };
  if (before && after && before.length <= longestMarked && after.length <= longestMarked) {
    const parts = markWords(before, after);
    if (keptShare(parts, before, after) >= leastKept) {
      const folded = foldParts(parts);
      const isShorter = !sameValue(folded, parts);
      return { ...named, kind: "words", parts, ...(isShorter && { folded }) };
    }
  }
  return { ...named, kind: "values", before, after, folded: longValues(before, after) };
};
