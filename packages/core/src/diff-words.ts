import type { DiffLine } from "./diff.ts";

export type TextRange = readonly [start: number, end: number];

export interface ChangedWords {
  old: readonly TextRange[];
  new: readonly TextRange[];
}

export interface DiffRow {
  old?: DiffLine;
  new?: DiffLine;
}

const longestLine = 2000;
const mostComparisons = 40_000;
const mostPairs = 400;
const leastAlike = 0.4;

const word = /[\p{L}\p{M}\p{N}_]+|\s+|./gsu;

const split = (text: string) => text.match(word) ?? [];

const weigh = (words: readonly string[]) =>
  words.reduce((sum, text) => sum + text.trim().length, 0);

const alike = (common: number, old: number, next: number) =>
  old + next === 0 ? 0 : (2 * common) / (old + next);

const commonWords = (old: readonly string[], next: readonly string[]) => {
  const width = next.length + 1;
  const best = new Uint32Array((old.length + 1) * width);
  const weights = next.map((text) => 1 + 2 * text.trim().length);
  for (let i = old.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--) {
      const at = i * width + j;
      best[at] =
        old[i] === next[j]
          ? best[at + width + 1]! + weights[j]!
          : Math.max(best[at + width]!, best[at + 1]!);
    }
  }
  const pairs: (readonly [number, number])[] = [];
  for (let i = 0, j = 0; i < old.length && j < next.length;) {
    const at = i * width + j;
    if (old[i] === next[j]) pairs.push([i++, j++]);
    else if (best[at + width]! >= best[at + 1]!) i++;
    else j++;
  }
  return pairs;
};

const changedRanges = (words: readonly string[], kept: ReadonlySet<number>): TextRange[] => {
  const ranges: [number, number][] = [];
  let at = 0;
  let isJoined = false;
  for (const [index, text] of words.entries()) {
    const end = at + text.length;
    const isSpace = text.trim() === "";
    if (!kept.has(index)) {
      if (isJoined) ranges.at(-1)![1] = end;
      else ranges.push([at, end]);
      isJoined = true;
    } else if (!isSpace) isJoined = false;
    at = end;
  }
  const line = words.join("");
  return ranges.map(([start, end]) => {
    const text = line.slice(start, end);
    return text.trim() === ""
      ? [start, end]
      : [end - text.trimStart().length, start + text.trimEnd().length];
  });
};

export const changedWords = (old: string, next: string): ChangedWords | null => {
  if (old === next || old.length > longestLine || next.length > longestLine) return null;
  const before = split(old);
  const after = split(next);
  const shorter = Math.min(before.length, after.length);
  let head = 0;
  while (head < shorter && before[head] === after[head]) head++;
  let tail = 0;
  while (tail < shorter - head && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  const middle = [
    before.slice(head, before.length - tail),
    after.slice(head, after.length - tail),
  ] as const;
  const pairs = middle[0].length * middle[1].length > mostComparisons ? [] : commonWords(...middle);
  const kept = (words: readonly string[], side: 0 | 1) =>
    new Set([
      ...Array.from({ length: head }, (_, index) => index),
      ...pairs.map((pair) => head + pair[side]),
      ...Array.from({ length: tail }, (_, index) => words.length - 1 - index),
    ]);
  const keptBefore = kept(before, 0);
  const common = weigh([...keptBefore].map((index) => before[index]!));
  if (alike(common, weigh(before), weigh(after)) < leastAlike) return null;
  return {
    old: changedRanges(before, keptBefore),
    new: changedRanges(after, kept(after, 1)),
  };
};

interface Bag {
  counts: ReadonlyMap<string, number>;
  weight: number;
}

const bagOf = ({ text }: DiffLine): Bag => {
  const words = split(text.slice(0, longestLine)).filter((part) => part.trim() !== "");
  const counts = new Map<string, number>();
  for (const part of words) counts.set(part, (counts.get(part) ?? 0) + 1);
  return { counts, weight: weigh(words) };
};

const likeness = (old: Bag, next: Bag) => {
  let common = 0;
  for (const [text, count] of old.counts)
    common += text.length * Math.min(count, next.counts.get(text) ?? 0);
  const score = alike(common, old.weight, next.weight);
  return score < leastAlike ? 0 : score;
};

const zip = (old: readonly DiffLine[], next: readonly DiffLine[]): DiffRow[] =>
  Array.from({ length: Math.max(old.length, next.length) }, (_, index) => ({
    ...(index < old.length && { old: old[index]! }),
    ...(index < next.length && { new: next[index]! }),
  }));

const pairChanged = (old: readonly DiffLine[], next: readonly DiffLine[]): DiffRow[] => {
  const size = old.length * next.length;
  if (size <= 1 || size > mostPairs) return zip(old, next);
  const width = next.length + 1;
  const before = old.map(bagOf);
  const after = next.map(bagOf);
  const scores = before.map((bag) => after.map((other) => likeness(bag, other)));
  const best = new Float64Array((old.length + 1) * width);
  for (let i = old.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--) {
      const at = i * width + j;
      const score = scores[i]![j]!;
      best[at] = Math.max(
        best[at + width]!,
        best[at + 1]!,
        score > 0 ? score + best[at + width + 1]! : 0,
      );
    }
  }
  const rows: DiffRow[] = [];
  let from: [number, number] = [0, 0];
  for (let i = 0, j = 0; i < old.length && j < next.length;) {
    const at = i * width + j;
    const score = scores[i]![j]!;
    if (score > 0 && best[at] === score + best[at + width + 1]!) {
      for (const row of zip(old.slice(from[0], i), next.slice(from[1], j))) rows.push(row);
      rows.push({ old: old[i]!, new: next[j]! });
      i++;
      j++;
      from = [i, j];
    } else if (best[at] === best[at + width]) i++;
    else j++;
  }
  for (const row of zip(old.slice(from[0]), next.slice(from[1]))) rows.push(row);
  return rows;
};

export const pairLines = (lines: readonly DiffLine[]): DiffRow[] => {
  const rows: DiffRow[] = [];
  let old: DiffLine[] = [];
  let next: DiffLine[] = [];
  const close = () => {
    for (const row of pairChanged(old, next)) rows.push(row);
    old = [];
    next = [];
  };
  for (const line of lines) {
    if (line.kind === "remove") old.push(line);
    else if (line.kind === "add") next.push(line);
    else {
      close();
      rows.push({ old: line, new: line });
    }
  }
  close();
  return rows;
};
