export interface SortKey {
  parts: number;
  size: number;
  fill: (part: number, rows: Uint32Array, keys: Uint32Array) => void;
}

export const lastKey = 0xffffffff;

const joined = (outer: SortKey, inner: SortKey): SortKey => {
  let innerKeys = new Uint32Array(0);
  return {
    parts: 1,
    size: outer.size * inner.size,
    fill: (_, rows, keys) => {
      if (innerKeys.length < rows.length) innerKeys = new Uint32Array(rows.length);
      outer.fill(0, rows, keys);
      inner.fill(0, rows, innerKeys);
      for (let at = 0; at < rows.length; at += 1)
        keys[at] = keys[at]! * inner.size + innerKeys[at]!;
    },
  };
};

const joinSmall = (sorts: readonly SortKey[]): readonly SortKey[] =>
  sorts.reduce<SortKey[]>((kept, sort) => {
    const last = kept.at(-1);
    return last && last.size * sort.size <= lastKey
      ? [...kept.slice(0, -1), joined(last, sort)]
      : [...kept, sort];
  }, []);

const digits = [
  { shift: 0, count: 2048 },
  { shift: 11, count: 2048 },
  { shift: 22, count: 1024 },
];

const countDigits = (keys: Uint32Array) => {
  const [low, middle, high] = digits.map(({ count }) => new Uint32Array(count));
  for (const key of keys) {
    low![key & 2047]! += 1;
    middle![(key >>> 11) & 2047]! += 1;
    high![key >>> 22]! += 1;
  }
  return [low!, middle!, high!];
};

const toStarts = (counts: Uint32Array) => {
  let start = 0;
  for (let at = 0; at < counts.length; at += 1) {
    const count = counts[at]!;
    counts[at] = start;
    start += count;
  }
};

export const sortRows = (given: Uint32Array, sorts: readonly SortKey[]): Uint32Array => {
  const size = given.length;
  if (size < 2 || sorts.length === 0) return given;
  let rows = given.slice();
  let nextRows = new Uint32Array(size);
  let keys = new Uint32Array(size);
  let nextKeys = new Uint32Array(size);
  for (const { parts, fill } of joinSmall(sorts).toReversed())
    for (let part = 0; part < parts; part += 1) {
      fill(part, rows, keys);
      for (const [at, starts] of countDigits(keys).entries()) {
        if (starts.includes(size)) continue;
        const { shift, count } = digits[at]!;
        toStarts(starts);
        for (let from = 0; from < size; from += 1) {
          const key = keys[from]!;
          const digit = (key >>> shift) & (count - 1);
          const to = starts[digit]!;
          starts[digit] = to + 1;
          nextKeys[to] = key;
          nextRows[to] = rows[from]!;
        }
        [keys, nextKeys] = [nextKeys, keys];
        [rows, nextRows] = [nextRows, rows];
      }
    }
  return rows;
};
