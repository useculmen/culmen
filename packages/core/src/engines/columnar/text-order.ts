import { compareValues, isMissing, textOrder } from "../grid/value-order.ts";
import { lastKey, sortRows } from "./radix.ts";

const words = 4;

const bytes = words * 4;

const sortedWords = 2;

const zero = 48;

const mostDigits = 30;

const digitWeight = 64;

const letterWeight = 128;

const knownCodes = 0x180;

const alphabet = "abcdefghijklmnopqrstuvwxyz";

const isDigit = (code: number) => code >= zero && code < zero + 10;

interface Weights {
  of: Uint8Array;
  isExact: boolean;
}

const createWeights = (): Weights => {
  const { locale, ignorePunctuation } = textOrder.resolvedOptions();
  const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const ascii = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at));
  const symbols = ascii.filter((sign) => !/[0-9a-z]/i.test(sign)).toSorted(compare);
  const letters = [...alphabet];
  const pairs = letters.flatMap((first) => [first, ...letters.map((second) => first + second)]);
  const inOrder = [...symbols, "0", "9", ...pairs];
  const of = new Uint8Array(knownCodes);
  for (const [at, symbol] of symbols.entries()) of[symbol.charCodeAt(0)] = at + 1;
  for (let code = 0; code < knownCodes; code += 1) {
    const sign = String.fromCharCode(code);
    const place = code < 65 ? -1 : letters.findIndex((letter) => compare(letter, sign) === 0);
    if (place >= 0) of[code] = letterWeight + place;
  }
  return {
    of,
    isExact:
      !ignorePunctuation &&
      inOrder.every((text, at) => at === 0 || compare(inOrder[at - 1]!, text) < 0),
  };
};

let weights: Weights | undefined;

const sharedStart = (texts: readonly string[]) => {
  const [first = ""] = texts;
  let shared = first.length;
  for (const text of texts) {
    let at = 0;
    while (at < shared && text.charCodeAt(at) === first.charCodeAt(at)) at += 1;
    shared = at;
    if (shared === 0) return 0;
  }
  while (shared > 0 && isDigit(first.charCodeAt(shared - 1))) shared -= 1;
  return shared;
};

const writeKey = (text: string, from: number, weightOf: Uint8Array, key: Uint8Array): boolean => {
  key.fill(0);
  let isKnown = true;
  let to = 0;
  let at = from;
  while (at < text.length) {
    const code = text.charCodeAt(at);
    if (!isDigit(code)) {
      const weight = code < knownCodes ? weightOf[code]! : 0;
      if (weight === 0) isKnown = false;
      if (to < bytes) key[to] = weight || 255;
      to += 1;
      at += 1;
      continue;
    }
    let end = at + 1;
    while (end < text.length && isDigit(text.charCodeAt(end))) end += 1;
    while (at < end - 1 && text.charCodeAt(at) === zero) at += 1;
    if (end - at > mostDigits) isKnown = false;
    if (to < bytes) key[to] = digitWeight + Math.min(end - at, mostDigits);
    to += 1;
    for (; at < end; at += 1, to += 1) if (to < bytes) key[to] = text.charCodeAt(at);
  }
  return isKnown;
};

const mergeIn = (
  known: Uint32Array,
  others: readonly number[],
  compare: (a: number, b: number) => number,
): Uint32Array => {
  if (others.length === 0) return known;
  const merged = new Uint32Array(known.length + others.length);
  let taken = 0;
  for (const [at, other] of others.entries()) {
    let step = 1;
    while (taken + step <= known.length && compare(known[taken + step - 1]!, other) <= 0) step *= 2;
    let low = taken + (step >> 1);
    let high = Math.min(known.length, taken + step - 1);
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (compare(known[middle]!, other) <= 0) low = middle + 1;
      else high = middle;
    }
    merged.set(known.subarray(taken, low), taken + at);
    merged[low + at] = other;
    taken = low;
  }
  merged.set(known.subarray(taken), taken + others.length);
  return merged;
};

export interface Ranked {
  order: Uint32Array;
  ranks: Uint32Array;
}

const ranksFor = (
  size: number,
  order: Uint32Array,
  isSame: (before: number, entry: number) => boolean,
): Uint32Array => {
  const ranks = new Uint32Array(size).fill(lastKey);
  let rank = 0;
  for (let at = 0; at < order.length; at += 1) {
    const entry = order[at]!;
    if (at > 0 && !isSame(order[at - 1]!, entry)) rank += 1;
    ranks[entry] = rank;
  }
  return ranks;
};

export const rankEntries = (entries: readonly unknown[]): Ranked => {
  weights ??= createWeights();
  const { of, isExact } = weights;
  const texts = entries.map((entry) => (typeof entry === "string" ? entry : String(entry)));
  const from = sharedStart(texts);
  const key = new Uint8Array(bytes);
  const view = new DataView(key.buffer);
  const keys = Array.from({ length: words }, () => new Uint32Array(texts.length));
  const isKnown = new Uint8Array(texts.length);
  let count = 0;
  const places = new Uint32Array(texts.length);
  for (let at = 0; at < texts.length; at += 1) {
    const isPlain = writeKey(texts[at]!, from, of, key);
    isKnown[at] = isExact && isPlain && typeof entries[at] === "string" ? 1 : 0;
    for (let word = 0; word < words; word += 1) keys[word]![at] = view.getUint32(word * 4);
    if (isMissing(entries[at])) continue;
    places[count] = at;
    count += 1;
  }

  const compareKeys = (a: number, b: number, first: number) => {
    for (let word = first; word < words; word += 1) {
      const order = keys[word]![a]! - keys[word]![b]!;
      if (order !== 0) return order;
    }
    return 0;
  };
  const compareEntries = (a: number, b: number) => compareValues(entries[a], entries[b]);
  const compareKnown = (a: number, b: number) =>
    compareKeys(a, b, sortedWords) || compareEntries(a, b);

  const rough = sortRows(places.subarray(0, count), [
    {
      parts: sortedWords,
      size: Infinity,
      fill: (part, rows, into) => {
        const word = keys[sortedWords - 1 - part]!;
        for (let at = 0; at < rows.length; at += 1) into[at] = word[rows[at]!]!;
      },
    },
  ]);
  const known = rough.filter((at) => isKnown[at] === 1);
  for (let start = 0; start < known.length;) {
    let end = start + 1;
    while (
      end < known.length &&
      keys[0]![known[start]!] === keys[0]![known[end]!] &&
      keys[1]![known[start]!] === keys[1]![known[end]!]
    )
      end += 1;
    if (end - start > 1) known.set([...known.subarray(start, end)].toSorted(compareKnown), start);
    start = end;
  }
  const others = Array.from(rough.filter((at) => isKnown[at] === 0)).toSorted(compareEntries);
  const order = mergeIn(known, others, compareEntries);

  return {
    order,
    ranks: ranksFor(entries.length, order, (before, entry) => {
      const isApart =
        (isKnown[before]! & isKnown[entry]!) === 1 && compareKeys(before, entry, 0) !== 0;
      return !isApart && compareEntries(before, entry) === 0;
    }),
  };
};

export const rankMore = (entries: readonly unknown[], last: Ranked): Ranked => {
  const compare = (a: number, b: number) => compareValues(entries[a], entries[b]);
  const from = last.ranks.length;
  const added = Array.from({ length: entries.length - from }, (_, at) => from + at)
    .filter((at) => !isMissing(entries[at]))
    .toSorted(compare);
  const order = mergeIn(last.order, added, compare);
  const { ranks } = last;
  return {
    order,
    ranks: ranksFor(entries.length, order, (before, entry) =>
      before < from && entry < from ? ranks[before] === ranks[entry] : compare(before, entry) === 0,
    ),
  };
};
