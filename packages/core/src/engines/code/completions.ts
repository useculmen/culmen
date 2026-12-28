import { fold } from "../../matches.ts";
import type { CodeCompletion, CodeCompletions } from "./contract.ts";

const mostShown = 50;

export const wordBefore = (text: string, cursor: number): string =>
  /[\p{L}\p{M}\p{N}_$]*$/u.exec(text.slice(Math.max(0, cursor - 200), cursor))![0];

const toCompletion = (completion: string | CodeCompletion): CodeCompletion =>
  typeof completion === "string" ? { label: completion } : completion;

export const listCompletions = (completions: CodeCompletions): readonly CodeCompletion[] =>
  completions.slice(0, mostShown).map(toCompletion);

export const matchCompletions = (
  completions: CodeCompletions,
  word: string,
): readonly CodeCompletion[] => {
  const wanted = fold(word);
  const all = completions.map(toCompletion);
  const starts = all.filter(({ label }) => fold(label).startsWith(wanted));
  const holds = all.filter(({ label }) => fold(label).indexOf(wanted) > 0);
  return [...starts, ...holds].slice(0, mostShown);
};

export const insertOf = ({ label, insert = label }: CodeCompletion): string => insert;
