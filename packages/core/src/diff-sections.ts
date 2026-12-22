import { parseDiff, type DiffLine } from "./diff.ts";
import { changedWords, pairLines, type TextRange } from "./diff-words.ts";
import {
  highlightLines,
  type CodeHighlighter,
  type CodeToken,
  type CodeTokenKind,
} from "./highlight.ts";

export interface DiffHunk {
  key: string;
  line: number;
  before: string;
  after: string;
}

export type DiffBlock =
  | { kind: "lines"; lines: readonly DiffLine[] }
  | { kind: "fold"; start: number; end: number; lines: readonly DiffLine[] };

export interface DiffSection {
  key: string;
  line: number;
  header?: DiffLine;
  blocks: readonly DiffBlock[];
}

export interface DiffFile {
  oldText?: string | undefined;
  newText?: string | undefined;
}

export interface DiffSections {
  sections: readonly DiffSection[];
  additions: number;
  deletions: number;
  isWhole: boolean;
}

export interface DiffPart {
  text: string;
  kind: CodeTokenKind | null;
  changed: boolean;
}

export type DiffParts = Record<"old" | "new", ReadonlyMap<DiffLine, readonly DiffPart[]>>;

interface Hunk {
  key: string;
  header: DiffLine;
  oldStart: number;
  newStart: number;
  lines: DiffLine[];
}

const linesAround = 3;
const smallestFold = 5;

const range = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/s;

const startOf = (from: string, count: string | undefined) => Number(from) + (count === "0" ? 1 : 0);

const hashOf = (text: string) => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++)
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  return (hash >>> 0).toString(36);
};

const signs = { hunk: "@", context: " ", add: "+", remove: "-" } as const;

const splitHunks = (lines: readonly DiffLine[]): Hunk[] => {
  const hunks: (Hunk & { heading: string })[] = [];
  for (const line of lines) {
    if (line.kind !== "hunk") {
      hunks.at(-1)!.lines.push(line);
      continue;
    }
    const [, oldFrom, oldCount, newFrom, newCount, heading] = range.exec(line.text)!;
    hunks.push({
      key: "",
      header: line,
      oldStart: startOf(oldFrom!, oldCount),
      newStart: startOf(newFrom!, newCount),
      heading: heading!,
      lines: [],
    });
  }
  const seen = new Map<string, number>();
  return hunks.map(({ heading, ...hunk }) => {
    const text = hunk.lines.map((line) => signs[line.kind] + line.text).join("\n");
    const hash = hashOf(`${heading}\n${text}`);
    const count = (seen.get(hash) ?? 0) + 1;
    seen.set(hash, count);
    return { ...hunk, key: count === 1 ? hash : `${hash}-${count}` };
  });
};

const firstChange = ({ lines, newStart }: Hunk) => {
  const index = lines.findIndex(({ kind }) => kind !== "context");
  return (
    newStart + lines.slice(0, Math.max(index, 0)).filter(({ kind }) => kind !== "remove").length
  );
};

export const diffHunks = (patch: string): DiffHunk[] =>
  splitHunks(parseDiff(patch).lines).map((hunk) => {
    const side = (other: DiffLine["kind"]) =>
      hunk.lines.flatMap(({ kind, text }) => (kind === other ? [] : [text])).join("\n");
    return {
      key: hunk.key,
      line: firstChange(hunk),
      before: side("add"),
      after: side("remove"),
    };
  });

const fillGaps = (
  hunks: readonly Hunk[],
  { oldText, newText }: DiffFile,
): DiffLine[][] | undefined => {
  const text = newText ?? oldText;
  if (text === undefined || hunks.length === 0) return undefined;
  const isNew = newText !== undefined;
  const file = text === "" ? [] : text.replace(/\n$/, "").split("\n");
  const gaps: DiffLine[][] = [];
  let oldNumber = 1;
  let newNumber = 1;
  const take = (count: number) => {
    const gap: DiffLine[] = [];
    for (let index = 0; index < count; index++) {
      const found = file[(isNew ? newNumber : oldNumber) - 1];
      if (found === undefined) return false;
      gap.push({
        kind: "context",
        text: found,
        oldNumber: oldNumber++,
        newNumber: newNumber++,
      });
    }
    gaps.push(gap);
    return true;
  };
  for (const { oldStart, newStart, lines } of hunks) {
    if (oldStart - oldNumber !== newStart - newNumber || newStart < newNumber) return undefined;
    if (!take(newStart - newNumber)) return undefined;
    for (const line of lines) {
      const number = isNew ? line.newNumber : line.oldNumber;
      if (number !== undefined && file[number - 1] !== line.text) return undefined;
      if (line.kind !== "add") oldNumber++;
      if (line.kind !== "remove") newNumber++;
    }
  }
  take(file.length + 1 - (isNew ? newNumber : oldNumber));
  return gaps;
};

const blocksOf = (
  lines: readonly DiffLine[],
  gap: readonly DiffLine[],
  isFolding: boolean,
): DiffBlock[] => {
  const blocks: DiffBlock[] = [];
  let shown: DiffLine[] = [];
  const close = () => {
    if (shown.length > 0) blocks.push({ kind: "lines", lines: shown });
    shown = [];
  };
  const fold = (hidden: readonly DiffLine[]) => {
    close();
    blocks.push({
      kind: "fold",
      start: hidden[0]!.newNumber!,
      end: hidden.at(-1)!.newNumber!,
      lines: hidden,
    });
  };
  let isGapFolded = gap.length === 0;
  for (let at = 0; at < lines.length;) {
    if (lines[at]!.kind !== "context") {
      shown.push(lines[at++]!);
      continue;
    }
    let end = at;
    while (lines[end]?.kind === "context") end++;
    const from = at === 0 ? at : at + linesAround;
    const to = end === lines.length ? end : end - linesAround;
    if (isFolding && to - from >= smallestFold) {
      shown.push(...lines.slice(at, from));
      const isLast = end === lines.length;
      fold(isLast ? [...lines.slice(from, to), ...gap] : lines.slice(from, to));
      if (isLast) isGapFolded = true;
      shown.push(...lines.slice(to, end));
    } else for (const line of lines.slice(at, end)) shown.push(line);
    at = end;
  }
  if (!isGapFolded) fold(gap);
  close();
  return blocks;
};

export const diffSections = (
  patch: string,
  { fold = false, ...file }: DiffFile & { fold?: boolean } = {},
): DiffSections => {
  const { lines, additions, deletions } = parseDiff(patch);
  const hunks = splitHunks(lines);
  const gaps = fillGaps(hunks, file);
  const first = gaps?.[0] ?? [];
  const sections = hunks.map((hunk, index) => ({
    key: hunk.key,
    line: firstChange(hunk),
    header: hunk.header,
    blocks: blocksOf(hunk.lines, gaps?.[index + 1] ?? [], fold),
  }));
  return {
    sections:
      first.length > 0
        ? [{ key: "", line: 1, blocks: blocksOf([], first, fold) }, ...sections]
        : sections,
    additions,
    deletions,
    isWhole: gaps !== undefined,
  };
};

const partsOf = (
  tokens: readonly CodeToken[],
  ranges: readonly TextRange[] = [],
): readonly DiffPart[] => {
  const parts: DiffPart[] = [];
  let at = 0;
  let next = 0;
  for (const { text, kind } of tokens) {
    let from = 0;
    while (from < text.length) {
      while (next < ranges.length && ranges[next]![1] <= at) next++;
      const [start, end] = ranges[next] ?? [Infinity, Infinity];
      const changed = start <= at;
      const length = Math.min(text.length - from, (changed ? end : start) - at);
      const last = parts.at(-1);
      const part = text.slice(from, from + length);
      if (last && last.kind === kind && last.changed === changed) last.text += part;
      else parts.push({ text: part, kind, changed });
      from += length;
      at += length;
    }
  }
  return parts;
};

const linesIn = (sections: readonly DiffSection[]) =>
  sections.flatMap(({ blocks }) => blocks.flatMap(({ lines }) => lines));

const sides = <T>() => ({ old: new Map<DiffLine, T>(), new: new Map<DiffLine, T>() });

export const diffParts = (
  { sections, isWhole }: DiffSections,
  {
    highlight,
    language,
    words,
  }: { highlight: CodeHighlighter | null; language: string | null; words: boolean },
): DiffParts => {
  const tokens = sides<readonly CodeToken[]>();
  const ranges = sides<readonly TextRange[]>();
  if (highlight && language) {
    const passages = isWhole ? [linesIn(sections)] : sections.map((section) => linesIn([section]));
    for (const passage of passages) {
      for (const [side, other] of [
        ["old", "add"],
        ["new", "remove"],
      ] as const) {
        const lines = passage.filter(({ kind }) => kind !== other);
        const colored = highlightLines(
          lines.map(({ text }) => text),
          language,
          highlight,
        );
        colored?.forEach((found, index) => tokens[side].set(lines[index]!, found));
      }
    }
  }
  if (words) {
    for (const row of sections.flatMap(({ blocks }) =>
      blocks.flatMap((block) => (block.kind === "lines" ? pairLines(block.lines) : [])),
    )) {
      if (!row.old || !row.new || row.old === row.new) continue;
      const changed = changedWords(row.old.text, row.new.text);
      if (!changed) continue;
      ranges.old.set(row.old, changed.old);
      ranges.new.set(row.new, changed.new);
    }
  }
  const combine = (side: "old" | "new") => {
    const parts = new Map<DiffLine, readonly DiffPart[]>();
    for (const line of new Set([...tokens[side].keys(), ...ranges[side].keys()]))
      parts.set(
        line,
        partsOf(
          tokens[side].get(line) ?? [{ text: line.text, kind: null }],
          ranges[side].get(line),
        ),
      );
    return parts;
  };
  return { old: combine("old"), new: combine("new") };
};
