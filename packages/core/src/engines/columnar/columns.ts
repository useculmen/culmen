import { isMissing } from "../grid/value-order.ts";

export type ColumnType = "text" | "number" | "date";

export interface NumberColumn {
  type: "number" | "date";
  values: Float64Array;
}

export interface TextColumn {
  type: "text";
  codes: Uint32Array;
  entries: unknown[];
  codeOf: Map<unknown, number> | "unread" | undefined;
}

export interface CodedValues {
  entries: readonly unknown[];
  codes: Uint32Array | Uint16Array | Uint8Array | Int32Array | Int16Array | Int8Array;
}

export type ColumnValues = ArrayLike<unknown> | CodedValues;

export type Column = NumberColumn | TextColumn;

const manyEntries = 2 ** 20;

const mostKnown = 2 ** 23;

const isoDate = /^\d{4}-\d{2}-\d{2}(?:T|$)/;

export const newColumn = (type: ColumnType): Column =>
  type === "text"
    ? { type, codes: new Uint32Array(0), entries: [], codeOf: new Map() }
    : { type, values: new Float64Array(0) };

const toNumber = (type: NumberColumn["type"], value: unknown): number => {
  if (isMissing(value)) return Number.NaN;
  if (type === "date" && value instanceof Date) return value.getTime();
  if (typeof value === "number") return value + 0;
  const time = type === "date" && isoDate.test(String(value)) ? Date.parse(String(value)) : NaN;
  if (!Number.isNaN(time)) return time;
  throw new TypeError(`A column of type "${type}" cannot hold ${JSON.stringify(value)}.`);
};

const toCode = (column: TextColumn, row: number, value: unknown): number => {
  if (column.codeOf === "unread")
    column.codeOf = new Map(column.entries.map((entry, code) => [entry, code]));
  const { entries, codeOf } = column;
  const known = codeOf?.get(value);
  if (known !== undefined) return known;
  const code = entries.push(value) - 1;
  codeOf?.set(value, code);
  const isMostlyNew = entries.length % manyEntries === 0 && entries.length * 2 > row;
  if (isMostlyNew || entries.length >= mostKnown) column.codeOf = undefined;
  return code;
};

export const readValue = (column: Column | undefined, row: number): unknown => {
  if (!column) return undefined;
  if (column.type === "text") return column.entries[column.codes[row]!];
  const value = column.values[row]! + 0;
  if (Number.isNaN(value)) return null;
  return column.type === "date" ? new Date(value) : value;
};

export const writeValue = (column: Column, row: number, value: unknown) => {
  if (column.type === "text") column.codes[row] = toCode(column, row, value);
  else column.values[row] = toNumber(column.type, value);
};

export const isCoded = (values: ColumnValues): values is CodedValues => "codes" in values;

const unknownCode = 2 ** 32 - 1;

const writeCoded = (column: Column, from: number, { entries, codes }: CodedValues) => {
  const { length } = codes;
  let largest = 0;
  for (let at = 0; at < length; at += 1) largest = Math.max(largest, codes[at]! >>> 0);
  if (length > 0 && largest >= entries.length)
    throw new TypeError(`There is no entry for the code ${largest}.`);
  if (column.type !== "text") {
    const numbers = entries.map((entry) => toNumber(column.type, entry));
    for (let at = 0; at < length; at += 1) column.values[from + at] = numbers[codes[at]!]!;
  } else if (column.entries.length === 0) {
    column.codes.set(codes, from);
    column.entries = [...entries];
    column.codeOf = entries.length >= mostKnown ? undefined : "unread";
  } else {
    const codeOf = new Uint32Array(entries.length).fill(unknownCode);
    for (let at = 0; at < length; at += 1) {
      const code = codes[at]!;
      if (codeOf[code] === unknownCode) codeOf[code] = toCode(column, from + at, entries[code]);
      column.codes[from + at] = codeOf[code]!;
    }
  }
};

export const writeValues = (column: Column, from: number, values: ColumnValues) => {
  if (isCoded(values)) {
    writeCoded(column, from, values);
    return;
  }
  if (column.type !== "text" && values instanceof Float64Array) column.values.set(values, from);
  else for (let at = 0; at < values.length; at += 1) writeValue(column, from + at, values[at]);
};

const grown = (size: number, needed: number) =>
  size === 0 ? needed : Math.max(needed, Math.ceil(size * 1.5));

export const makeRoom = (column: Column, needed: number) => {
  if (column.type === "text") {
    if (column.codes.length >= needed) return;
    const codes = new Uint32Array(grown(column.codes.length, needed));
    codes.set(column.codes);
    column.codes = codes;
  } else if (column.values.length < needed) {
    const values = new Float64Array(grown(column.values.length, needed));
    values.set(column.values);
    column.values = values;
  }
};
