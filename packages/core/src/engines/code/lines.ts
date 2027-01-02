import {
  codeScanner,
  highlightCode,
  highlightLines,
  type CodeHighlighter,
  type CodeScanner,
  type CodeTokenKind,
} from "../../highlight.ts";
import { changedSpan } from "./changed-span.ts";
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

const markParts = (tokens: readonly CodePart[], marks: readonly Mark[]): readonly CodePart[] => {
  if (marks.length === 0) return tokens;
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

const hasSameParts = (a: readonly CodePart[], b: readonly CodePart[]) =>
  a.length === b.length &&
  a.every((part, index) => {
    const other = b[index]!;
    return part.text === other.text && part.kind === other.kind && part.problem === other.problem;
  });

interface ScannedLine {
  text: string;
  parts: readonly CodePart[];
  startsToken: boolean;
}

interface Scan {
  lines: readonly ScannedLine[];
  from: number;
  to: number;
}

const part = (text: string, kind: CodeTokenKind | null): CodePart => ({
  text,
  kind,
  problem: null,
});

const plainParts = (text: string) => (text === "" ? [] : [part(text, null)]);

const ownCopy = (text: string) => ` ${text}`.slice(1);

const scanLines = (
  scanner: CodeScanner,
  code: string,
  from: number,
  isKnownAt: (line: number) => boolean,
): ScannedLine[] => {
  const lines: ScannedLine[] = [];
  let lineStart = from;
  let startsToken = true;
  let ends: number[] = [];
  let kinds: (CodeTokenKind | null)[] = [];
  const add = (end: number, kind: CodeTokenKind | null) => {
    if (kind === null && kinds.length > 0 && kinds.at(-1) === null) ends[ends.length - 1] = end;
    else {
      ends.push(end);
      kinds.push(kind);
    }
  };
  const endLine = (end: number) => {
    const text = ownCopy(code.slice(lineStart, end));
    const parts = ends.map((to, index) =>
      part(text.slice((ends[index - 1] ?? lineStart) - lineStart, to - lineStart), kinds[index]!),
    );
    lines.push({ text, parts, startsToken });
    lineStart = end + 1;
    ends = [];
    kinds = [];
  };
  const newlineFrom = (at: number) => {
    const found = code.indexOf("\n", at);
    return found === -1 ? Infinity : found;
  };
  let newline = newlineFrom(from);
  let isKnown = false;
  scanner.scan(code, from, (start, end, kind) => {
    let at = start;
    while (newline < end) {
      if (newline > at) add(newline, kind);
      endLine(newline);
      at = newline + 1;
      startsToken = at === end && kind === null;
      newline = newlineFrom(at);
    }
    if (at < end) add(end, kind);
    isKnown = lineStart === end && startsToken && isKnownAt(lines.length);
    return !isKnown;
  });
  if (!isKnown) endLine(code.length);
  return lines;
};

const scannerOf = ({ language, highlight }: CodeLook): CodeScanner | "plain" | "custom" => {
  if (!highlight || !language) return "plain";
  return highlight === highlightCode ? (codeScanner(language) ?? "plain") : "custom";
};

const createScan = () => {
  let code: string | undefined;
  let language: string | undefined;
  let highlight: CodeHighlighter | null = null;
  let scanner: ReturnType<typeof scannerOf> = "plain";
  let lines: readonly ScannedLine[] = [];

  const scanAll = (
    next: string,
    look: CodeLook,
    given: ReturnType<typeof scannerOf>,
  ): readonly ScannedLine[] => {
    const texts = next.split("\n");
    if (given === "custom") {
      const tokens = highlightLines(texts, look.language!, look.highlight!);
      return texts.map((text, index) => ({
        text,
        parts: tokens?.[index]!.map((token) => part(token.text, token.kind)) ?? plainParts(text),
        startsToken: false,
      }));
    }
    if (given === "plain")
      return texts.map((text) => ({ text, parts: plainParts(text), startsToken: true }));
    return scanLines(given, next, 0, () => false);
  };

  return (next: string, look: CodeLook): Scan => {
    const isSameLook = look.language === language && look.highlight === highlight;
    if (code === undefined || !isSameLook || scanner === "custom") {
      const nextScanner = scannerOf(look);
      lines = scanAll(next, look, nextScanner);
      ({ language, highlight } = look);
      scanner = nextScanner;
      code = next;
      return { lines, from: 0, to: lines.length };
    }
    if (next === code) return { lines, from: 0, to: 0 };
    const last = lines;
    const before = code;
    code = next;
    const { start, end, oldEnd } = changedSpan(before, next);
    let first = 0;
    let offset = 0;
    while (offset + last[first]!.text.length < start) {
      offset += last[first]!.text.length + 1;
      first += 1;
    }
    let lastChanged = first;
    let oldStart = offset;
    while (oldStart + last[lastChanged]!.text.length < oldEnd) {
      oldStart += last[lastChanged]!.text.length + 1;
      lastChanged += 1;
    }
    const lineEnd = next.indexOf("\n", end);
    const changed = next.slice(offset, lineEnd === -1 ? next.length : lineEnd).split("\n");
    const shift = changed.length - (lastChanged - first + 1);
    const after = first + changed.length;
    if (scanner === "plain") {
      const parts = changed.map((given) => {
        const text = ownCopy(given);
        return { text, parts: plainParts(text), startsToken: true };
      });
      lines = [...last.slice(0, first), ...parts, ...last.slice(lastChanged + 1)];
      return { lines, from: first, to: after };
    }
    let from = first;
    let between = "";
    while (from > 0 && !(last[from]!.startsToken && scanner.isSettled(between))) {
      from -= 1;
      between = `${last[from]!.text}\n${between}`;
      offset -= last[from]!.text.length + 1;
    }
    const scanned = scanLines(scanner, next, offset, (count) => {
      const line = from + count;
      return line >= after && (last[line - shift]?.startsToken ?? false);
    });
    const to = from + scanned.length;
    lines = [...last.slice(0, from), ...scanned, ...last.slice(to - shift)];
    return { lines, from, to };
  };
};

export const createCodeLines = () => {
  const scan = createScan();
  let last: readonly CodeLine[] = [];
  let hadProblems = false;
  let count = 0;
  return (value: string, look: CodeLook): readonly CodeLine[] => {
    const { problems } = look;
    const { lines: scanned, from, to } = scan(value, look);
    const byLine = Map.groupBy(problems, ({ line }) => line);
    const draw = (index: number, old: CodeLine | undefined): CodeLine => {
      const { text, parts: tokens } = scanned[index]!;
      const found = byLine.get(index + 1) ?? [];
      const marks = found.map((problem) => ({
        ...problemRange(text, problem),
        level: levelOf(problem),
      }));
      const parts = markParts(tokens, marks);
      const problem = worst(found.map(levelOf));
      if (old?.text === text && old.problem === problem && hasSameParts(old.parts, parts))
        return old;
      if (!old) count += 1;
      return { id: old?.id ?? count, text, parts, problem };
    };

    const shift = scanned.length - last.length;
    const oldTo = to - shift;
    const longest = Math.min(to, oldTo);
    let first = from;
    while (first < longest && last[first]!.text === scanned[first]!.text) first += 1;
    let end = to;
    while (
      end - Math.max(shift, 0) > first &&
      last[end - 1 - shift]!.text === scanned[end - 1]!.text
    )
      end -= 1;
    const drawn = scanned.slice(from, to).map((_, at) => {
      const index = from + at;
      const isAfter = index >= end;
      return draw(
        index,
        isAfter ? last[index - shift] : index < end - shift ? last[index] : undefined,
      );
    });
    const isSame = shift === 0 && drawn.every((line, at) => line === last[from + at]);
    let lines = isSame ? last : [...last.slice(0, from), ...drawn, ...last.slice(oldTo)];
    if (problems.length > 0 || hadProblems) {
      const marked = lines.map((line, index) =>
        line.problem !== null || byLine.has(index + 1) ? draw(index, line) : line,
      );
      if (marked.some((line, index) => line !== lines[index])) lines = marked;
    }
    hadProblems = problems.length > 0;
    last = lines;
    return last;
  };
};
