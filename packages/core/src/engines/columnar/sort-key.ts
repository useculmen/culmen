import type { Column, NumberColumn, TextColumn } from "./columns.ts";
import { lastKey, type SortKey } from "./radix.ts";
import { rankEntries, rankMore, type Ranked } from "./text-order.ts";

const unitsOf: Record<NumberColumn["type"], readonly { times: number; per: number }[]> = {
  number: [
    { times: 1, per: 1 },
    { times: 100, per: 1 },
  ],
  date: [
    { times: 1, per: 86_400_000 },
    { times: 1, per: 1000 },
    { times: 1, per: 1 },
  ],
};

const fewAdded = 1000;

const ranksOf = new WeakMap<TextColumn, Ranked>();

const textKey = (column: TextColumn, isDescending: boolean): SortKey => {
  const { codes, entries } = column;
  const known = ranksOf.get(column);
  const added = entries.length - (known?.ranks.length ?? 0);
  const ranked =
    known && added < fewAdded
      ? added === 0
        ? known
        : rankMore(entries, known)
      : rankEntries(entries);
  ranksOf.set(column, ranked);
  const { ranks } = ranked;
  const missing = entries.length;
  const keyOf = ranks.map((rank) =>
    rank === lastKey ? missing : isDescending ? missing - 1 - rank : rank,
  );
  return {
    parts: 1,
    size: missing + 1,
    fill: (_, rows, keys) => {
      for (let at = 0; at < rows.length; at += 1) keys[at] = keyOf[codes[rows[at]!]!]!;
    },
  };
};

const stepsOf = (type: NumberColumn["type"], values: Float64Array, rows: Uint32Array) => {
  const units = unitsOf[type];
  let unit = 0;
  let { times, per } = units[0]!;
  let low = Infinity;
  let high = -Infinity;
  for (let at = 0; at < rows.length; at += 1) {
    const value = values[rows[at]!]!;
    if (Number.isNaN(value)) continue;
    while ((Math.round((value * times) / per) * per) / times !== value) {
      unit += 1;
      const next = units[unit];
      if (!next) return undefined;
      ({ times, per } = next);
    }
    if (value < low) low = value;
    if (value > high) high = value;
  }
  const first = Math.round((low * times) / per);
  const last = Math.round((high * times) / per);
  const missing = low > high ? 0 : last - first + 1;
  return missing < lastKey ? { times, per, first, last, missing } : undefined;
};

const numberKey = (
  { type, values }: NumberColumn,
  isDescending: boolean,
  sorted: Uint32Array,
): SortKey => {
  const steps = stepsOf(type, values, sorted);
  if (steps) {
    const { times, per, first, last, missing } = steps;
    return {
      parts: 1,
      size: missing + 1,
      fill: (_, rows, keys) => {
        for (let at = 0; at < rows.length; at += 1) {
          const value = values[rows[at]!]!;
          const step = Math.round((value * times) / per);
          keys[at] = Number.isNaN(value) ? missing : isDescending ? last - step : step - first;
        }
      },
    };
  }
  const bits = new Uint32Array(values.buffer, values.byteOffset, values.length * 2);
  return {
    parts: 2,
    size: Infinity,
    fill: (part, rows, keys) => {
      for (let at = 0; at < rows.length; at += 1) {
        const row = rows[at]!;
        const high = bits[2 * row + 1]!;
        const isNegative = high >>> 31 === 1;
        const word = part === 0 ? bits[2 * row]! : isNegative ? high : high ^ 0x80000000;
        const isTurned = isNegative !== isDescending;
        keys[at] = Number.isNaN(values[row]!) ? lastKey : isTurned ? ~word : word;
      }
    },
  };
};

export const sortKeyOf = (column: Column, isDescending: boolean, rows: Uint32Array): SortKey =>
  column.type === "text" ? textKey(column, isDescending) : numberKey(column, isDescending, rows);
