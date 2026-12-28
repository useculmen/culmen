import { highlightLines, type CodeHighlighter, type CodeToken } from "../../highlight.ts";
import type { CodeLine, CodePart, CodeProblem, CodeProblemLevel } from "./contract.ts";

export interface CodeLook {
  language: string | undefined;
  highlight: CodeHighlighter | null;
  problems: readonly CodeProblem[];
}

interface Mark {
  start: number;
  end: number;
  level: CodeProblemLevel;
}

const levelOf = ({ level = "error" }: CodeProblem) => level;

const worst = (levels: readonly CodeProblemLevel[]): CodeProblemLevel | null =>
  levels.includes("error") ? "error" : (levels[0] ?? null);

const placeOf = (text: string, { column, length }: CodeProblem) => {
  if (column === undefined) {
    const start = text.length - text.trimStart().length;
    return { start, end: Math.max(start, text.trimEnd().length) };
  }
  const start = Math.min(Math.max(column - 1, 0), text.length);
  if (length !== undefined)
    return { start, end: Math.min(start + Math.max(length, 1), text.length) };
  const word = /^[\p{L}\p{N}_$]+/u.exec(text.slice(start))?.[0].length ?? 1;
  return { start, end: Math.min(start + word, text.length) };
};

export const problemRange = (text: string, problem: CodeProblem) => {
  const { start, end } = placeOf(text, problem);
  return end > start ? { start, end } : { start: Math.max(start - 1, 0), end: start };
};

const markParts = (tokens: readonly CodeToken[], marks: readonly Mark[]): CodePart[] => {
  if (marks.length === 0) return tokens.map(({ text, kind }) => ({ text, kind, problem: null }));
  const cuts = marks.flatMap(({ start, end }) => [start, end]);
  const parts: CodePart[] = [];
  let at = 0;
  for (const { text, kind } of tokens) {
    const end = at + text.length;
    const edges = [...new Set([at, ...cuts.filter((cut) => cut > at && cut < end), end])];
    edges.sort((a, b) => a - b);
    for (const [index, from] of edges.slice(0, -1).entries()) {
      const levels = marks.filter((mark) => mark.start <= from && mark.end > from);
      parts.push({
        text: text.slice(from - at, edges[index + 1]! - at),
        kind,
        problem: worst(levels.map(({ level }) => level)),
      });
    }
    at = end;
  }
  return parts;
};

const isSameLine = (a: Omit<CodeLine, "id">, b: Omit<CodeLine, "id">) =>
  a.text === b.text &&
  a.problem === b.problem &&
  a.parts.length === b.parts.length &&
  a.parts.every((part, index) => {
    const other = b.parts[index]!;
    return part.text === other.text && part.kind === other.kind && part.problem === other.problem;
  });

export const createCodeLines = () => {
  let last: readonly CodeLine[] = [];
  let count = 0;
  return (value: string, { language, highlight, problems }: CodeLook): readonly CodeLine[] => {
    const texts = value.split("\n");
    const tokens = highlight && language ? highlightLines(texts, language, highlight) : null;
    const byLine = Map.groupBy(problems, ({ line }) => line);
    const next = texts.map((text, index) => {
      const found = byLine.get(index + 1) ?? [];
      const marks = found.map((problem) => ({
        ...problemRange(text, problem),
        level: levelOf(problem),
      }));
      const plain = text === "" ? [] : [{ text, kind: null }];
      return {
        text,
        parts: markParts(tokens?.[index] ?? plain, marks),
        problem: worst(found.map(levelOf)),
      };
    });
    const longest = Math.min(last.length, next.length);
    let before = 0;
    while (before < longest && last[before]!.text === texts[before]) before += 1;
    let after = 0;
    while (after < longest - before && last.at(-1 - after)!.text === texts.at(-1 - after))
      after += 1;
    const shift = next.length - last.length;
    const lines = next.map((line, index) => {
      const isAfter = index >= next.length - after;
      const old = isAfter
        ? last[index - shift]
        : index < last.length - after
          ? last[index]
          : undefined;
      if (old && isSameLine(old, line)) return old;
      if (old) return { ...line, id: old.id };
      count += 1;
      return { ...line, id: count };
    });
    const isSame =
      lines.length === last.length && lines.every((line, index) => line === last[index]);
    if (!isSame) last = lines;
    return last;
  };
};
