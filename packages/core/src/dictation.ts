import type { PromptRange } from "./prompt-format.ts";

export interface Dictation {
  range: PromptRange;
  kept: number;
}

const words = (text: string) =>
  [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)].filter(
    ({ isWordLike }) => isWordLike,
  );

export const countWords = (text: string): number => words(text).length;

export const wordsAfter = (text: string, count: number): string => {
  if (count === 0) return text.trim();
  const next = words(text)[count];
  return next ? text.slice(next.index).trim() : "";
};

export const spaceDictation = (text: string, around: string, { start, end }: PromptRange) => {
  if (text === "") return "";
  const before = /\S/.test(around.charAt(start - 1)) ? " " : "";
  const after = /[^\s.,;:!?)]/.test(around.charAt(end)) ? " " : "";
  return `${before}${text}${after}`;
};

export const followEdit = (
  dictation: Dictation,
  heard: string,
  before: string,
  after: string,
): Dictation => {
  if (before === after) return dictation;
  const { range } = dictation;
  const moved = after.length - before.length;
  if (after.endsWith(before.slice(range.start)))
    return { ...dictation, range: { start: range.start + moved, end: range.end + moved } };
  if (after.startsWith(before.slice(0, range.end))) return dictation;
  let same = 0;
  while (before.at(-1 - same) === after.at(-1 - same)) same += 1;
  const end = Math.max(before.length - same, range.end) + moved;
  return { range: { start: end, end }, kept: countWords(heard) };
};
