import { readValue, type Column } from "./columns.ts";

export interface Grouping<V> {
  ids: Uint32Array;
  values: V[];
}

const unknown = 0xffffffff;

const mostListed = 2 ** 24;

const createNumbering = (size: number) => {
  if (size <= mostListed) {
    const known = new Uint32Array(size).fill(unknown);
    return {
      get: (key: number) => known[key]!,
      set: (key: number, id: number) => {
        known[key] = id;
      },
    };
  }
  const known = new Map<number, number>();
  return {
    get: (key: number) => known.get(key) ?? unknown,
    set: (key: number, id: number) => {
      known.set(key, id);
    },
  };
};

export const groupRows = <V>(
  column: Column | undefined,
  rows: Uint32Array,
  nameOf: (value: unknown) => V,
): Grouping<V> => {
  const ids = new Uint32Array(rows.length);
  const named = new Map<V, number>();
  const values: V[] = [];
  const enter = (value: unknown) => {
    const name = nameOf(value);
    const known = named.get(name);
    if (known !== undefined) return known;
    named.set(name, values.length);
    return values.push(name) - 1;
  };
  if (!column) {
    if (rows.length > 0) enter(undefined);
  } else if (column.type === "text") {
    const { codes, entries } = column;
    const idOf = new Uint32Array(entries.length).fill(unknown);
    for (let at = 0; at < rows.length; at += 1) {
      const code = codes[rows[at]!]!;
      if (idOf[code] === unknown) idOf[code] = enter(entries[code]);
      ids[at] = idOf[code]!;
    }
  } else {
    const idOf = new Map<number, number>();
    for (let at = 0; at < rows.length; at += 1) {
      const row = rows[at]!;
      const value = column.values[row]!;
      let id = idOf.get(value);
      if (id === undefined) {
        id = enter(readValue(column, row));
        idOf.set(value, id);
      }
      ids[at] = id;
    }
  }
  return { ids, values };
};

export const pairUp = (
  outer: Uint32Array,
  outerCount: number,
  inner: Uint32Array,
  innerCount: number,
): Grouping<readonly [outer: number, inner: number]> => {
  const ids = new Uint32Array(outer.length);
  const values: (readonly [number, number])[] = [];
  const known = createNumbering(outerCount * innerCount);
  for (let at = 0; at < outer.length; at += 1) {
    const key = outer[at]! * innerCount + inner[at]!;
    let id = known.get(key);
    if (id === unknown) {
      id = values.push([outer[at]!, inner[at]!]) - 1;
      known.set(key, id);
    }
    ids[at] = id;
  }
  return { ids, values };
};
