import {
  isCompleteFilter,
  isFilledFilter,
  isFilterGroup,
  matchesFilter,
  type FilterGroup,
  type FilterRule,
  type GridFilter,
} from "../../filter.ts";
import { readValue, type Column, type NumberColumn } from "./columns.ts";

export type Columns = ReadonlyMap<string, Column>;

type Mask = Uint8Array;

type Range = readonly [low: number, high: number];

const dayLength = 86_400_000;

const nothing: Range = [Number.NaN, Number.NaN];

const rangeOfBound = (type: NumberColumn["type"], bound: string): Range | undefined => {
  if (type === "number") {
    const value = bound.trim() === "" ? Number.NaN : Number(bound);
    return [value, value];
  }
  const start = /^\d{4}-\d{2}-\d{2}$/.test(bound) ? Date.parse(bound) : Number.NaN;
  return !Number.isNaN(start) && new Date(start).toISOString().startsWith(bound)
    ? [start, start + dayLength - 1]
    : undefined;
};

const rangesOf = (
  type: NumberColumn["type"],
  { operator, values }: GridFilter,
): readonly Range[] | undefined => {
  if (operator === "contains" || operator === "not-contains") return undefined;
  const bounds = values.map((value) => rangeOfBound(type, value));
  if (!bounds.every((bound) => bound !== undefined)) return undefined;
  const [first = nothing, second = nothing] = bounds;
  switch (operator) {
    case "is":
    case "is-not":
      return bounds;
    case "at-least":
      return [[first[0], Infinity]];
    case "at-most":
      return [[-Infinity, first[1]]];
    case "between":
      return [[first[0], second[1]]];
    case "empty":
    case "not-empty":
      return [[-Infinity, Infinity]];
  }
};

const isTurned = ({ operator }: GridFilter) => operator === "is-not" || operator === "empty";

const matchNumbers = ({ type, values }: NumberColumn, filter: GridFilter, mask: Mask): boolean => {
  const ranges = rangesOf(type, filter);
  if (!ranges) return false;
  for (const [low, high] of ranges)
    for (let row = 0; row < mask.length; row += 1) {
      const value = values[row]!;
      if (value >= low && value <= high) mask[row] = 1;
    }
  if (isTurned(filter)) for (let row = 0; row < mask.length; row += 1) mask[row] = 1 - mask[row]!;
  return true;
};

const matchRule = (columns: Columns, filter: GridFilter, size: number): Mask => {
  const mask = new Uint8Array(size);
  const column = columns.get(filter.key);
  if (!column) return mask.fill(matchesFilter(undefined, filter) ? 1 : 0);
  if (column.type === "text") {
    const { codes, entries } = column;
    const passes = Uint8Array.from(entries, (entry) => (matchesFilter(entry, filter) ? 1 : 0));
    for (let row = 0; row < size; row += 1) mask[row] = passes[codes[row]!]!;
  } else if (!matchNumbers(column, filter, mask))
    for (let row = 0; row < size; row += 1)
      mask[row] = matchesFilter(readValue(column, row), filter) ? 1 : 0;
  return mask;
};

const combine = (masks: readonly Mask[], match: FilterGroup["match"]): Mask | undefined => {
  const [first, ...others] = masks;
  if (!first) return undefined;
  for (const other of others)
    if (match === "all") for (let row = 0; row < first.length; row += 1) first[row]! &= other[row]!;
    else for (let row = 0; row < first.length; row += 1) first[row]! |= other[row]!;
  return first;
};

const matchGroup = (columns: Columns, group: FilterGroup, size: number): Mask | undefined =>
  combine(
    group.rules.flatMap((rule) => {
      if (isFilterGroup(rule)) return matchGroup(columns, rule, size) ?? [];
      return isFilledFilter(rule) ? matchRule(columns, rule, size) : [];
    }),
    group.match,
  );

const everyRow = (size: number) => {
  const rows = new Uint32Array(size);
  for (let row = 0; row < size; row += 1) rows[row] = row;
  return rows;
};

export const matchingRows = (
  columns: Columns,
  filters: readonly FilterRule[],
  size: number,
): Uint32Array => {
  const mask = combine(
    filters.flatMap((rule) => {
      if (isFilterGroup(rule)) return matchGroup(columns, rule, size) ?? [];
      return isCompleteFilter(rule) ? matchRule(columns, rule, size) : [];
    }),
    "all",
  );
  if (!mask) return everyRow(size);
  let count = 0;
  for (let row = 0; row < size; row += 1) count += mask[row]!;
  const rows = new Uint32Array(count);
  let to = 0;
  for (let row = 0; to < count; row += 1) {
    rows[to] = row;
    to += mask[row]!;
  }
  return rows;
};
