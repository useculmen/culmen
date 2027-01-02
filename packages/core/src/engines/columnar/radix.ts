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

const mostBuckets = 4800;

const largestKey = (keys: Uint32Array) => {
  let largest = 0;
  for (let at = 0; at < keys.length; at += 1) if (keys[at]! > largest) largest = keys[at]!;
  return largest;
};

const countDigits = (keys: Uint32Array, base: number) => {
  const counts = new Uint32Array(base);
  const share = 1 / base;
  for (let at = 0; at < keys.length; at += 1) {
    const key = keys[at]!;
    counts[key - (((key + 0.5) * share) >>> 0) * base]! += 1;
  }
  return counts;
};

const toStarts = (counts: Uint32Array) => {
  let start = 0;
  for (let at = 0; at < counts.length; at += 1) {
    const count = counts[at]!;
    counts[at] = start;
    start += count;
  }
};

interface Pairs {
  keys: Uint32Array;
  rows: Uint32Array;
}

const spread = (from: Pairs, to: Pairs, base: number, starts: Uint32Array) => {
  const { keys, rows } = from;
  const { keys: nextKeys, rows: nextRows } = to;
  const share = 1 / base;
  for (let at = 0; at < keys.length; at += 1) {
    const key = keys[at]!;
    const rest = ((key + 0.5) * share) >>> 0;
    const digit = key - rest * base;
    const place = starts[digit]!;
    starts[digit] = place + 1;
    nextKeys[place] = rest;
    nextRows[place] = rows[at]!;
  }
};

const spreadRows = ({ keys, rows }: Pairs, nextRows: Uint32Array, starts: Uint32Array) => {
  for (let at = 0; at < keys.length; at += 1) {
    const digit = keys[at]!;
    const place = starts[digit]!;
    starts[digit] = place + 1;
    nextRows[place] = rows[at]!;
  }
};

export const sortRows = (given: Uint32Array, sorts: readonly SortKey[]): Uint32Array => {
  const size = given.length;
  if (size < 2 || sorts.length === 0) return given;
  let pairs: Pairs = { keys: new Uint32Array(size), rows: given };
  let next: Pairs = { keys: new Uint32Array(size), rows: new Uint32Array(size) };
  for (const { parts, size: keyCount, fill } of joinSmall(sorts).toReversed())
    for (let part = 0; part < parts; part += 1) {
      fill(part, pairs.rows, pairs.keys);
      const span = Number.isFinite(keyCount) ? keyCount : largestKey(pairs.keys) + 1;
      const passes = Math.ceil(Math.log(span) / Math.log(mostBuckets));
      const base = Math.ceil(span ** (1 / passes)) | 1;
      for (let pass = 0; pass < passes; pass += 1) {
        const starts = countDigits(pairs.keys, base);
        toStarts(starts);
        if (pass < passes - 1) spread(pairs, next, base, starts);
        else spreadRows(pairs, next.rows, starts);
        const spare = pairs.rows === given ? new Uint32Array(size) : pairs.rows;
        [pairs, next] = [next, { keys: pairs.keys, rows: spare }];
      }
    }
  return pairs.rows;
};
