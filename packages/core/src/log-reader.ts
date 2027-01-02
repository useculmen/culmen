import { isCompleteFilter, matchesFilter, type GridFilter } from "./filter.ts";
import { plainLogText, type LogFacts, type LogLevel, type LogLine } from "./log-viewer.ts";
import { fold } from "./matches.ts";
import { slideOf } from "./slide.ts";

export interface LogReading extends LogFacts {
  filtered: readonly LogLine[];
  matches: readonly LogLine[];
}

type Test = (line: LogLine) => boolean;

interface Found {
  query: string;
  lines: readonly LogLine[];
}

interface Passed {
  tests: readonly Test[];
  lines: readonly LogLine[];
}

interface FoldedText {
  text: string;
  starts: Uint32Array;
}

interface Block extends LogFacts {
  lines: readonly LogLine[];
  folded?: FoldedText;
  found?: Found;
  passed?: Passed;
}

const blockSize = 512;

const createBlock = (lines: readonly LogLine[]): Block => {
  const levels = new Set<LogLevel>();
  const sources = new Set<string>();
  for (const { level, source } of lines) {
    if (level) levels.add(level);
    if (source) sources.add(source);
  }
  return {
    lines,
    levels,
    sources,
    firstTime: lines.find(({ time }) => time !== undefined)?.time,
    lastTime: lines.findLast(({ time }) => time !== undefined)?.time,
  };
};

const addBlocks = (blocks: Block[], lines: readonly LogLine[], from: number, to: number) => {
  for (let at = from; at < to; at += blockSize)
    blocks.push(createBlock(lines.slice(at, Math.min(at + blockSize, to))));
};

const blocksOf = (
  lines: readonly LogLine[],
  before: readonly LogLine[],
  blocks: readonly Block[],
): Block[] => {
  const next: Block[] = [];
  const slide = slideOf(before, lines);
  let taken = 0;
  let start = 0;
  if (slide)
    for (const block of blocks) {
      const from = start - slide.dropped;
      start += block.lines.length;
      const to = start - slide.dropped;
      if (to <= 0) continue;
      if (to > slide.kept || (block === blocks.at(-1) && block.lines.length < blockSize)) break;
      if (from >= 0) next.push(block);
      else addBlocks(next, lines, 0, to);
      taken = to;
    }
  addBlocks(next, lines, taken, lines.length);
  return next;
};

const isPlain = (text: string) => !/[^\0-\u007F]/.test(text);

const foldLines = (lines: readonly LogLine[]): FoldedText => {
  const texts = lines.map(plainLogText);
  const whole = texts.join("\n");
  const areSame = isPlain(whole);
  const folded = areSame ? texts : texts.map(fold);
  const starts = new Uint32Array(lines.length + 1);
  for (let at = 0; at < folded.length; at += 1)
    starts[at + 1] = starts[at]! + folded[at]!.length + 1;
  return { text: areSame ? whole.toLowerCase() : folded.join("\n"), starts };
};

const findLines = (block: Block, query: string): readonly LogLine[] => {
  if (block.found?.query === query) return block.found.lines;
  const { text, starts } = (block.folded ??= foldLines(block.lines));
  const lines: LogLine[] = [];
  let line = 0;
  let at = text.indexOf(query);
  while (at !== -1) {
    while (starts[line + 1]! <= at) line += 1;
    const end = starts[line + 1]!;
    const isInside = at + query.length < end;
    if (isInside) lines.push(block.lines[line]!);
    at = text.indexOf(query, isInside ? end : at + 1);
  }
  block.found = { query, lines };
  return lines;
};

const isLogField = (key: string): key is "level" | "source" => key === "level" || key === "source";

const testsOf = (filters: readonly GridFilter[]): readonly Test[] =>
  filters.flatMap((filter) => {
    const { key } = filter;
    if (!isLogField(key) || !isCompleteFilter(filter)) return [];
    const answers = new Map<string | undefined, boolean>();
    return (line: LogLine) => {
      const value = line[key];
      const known = answers.get(value) ?? matchesFilter(value, filter);
      answers.set(value, known);
      return known;
    };
  });

const passes = (line: LogLine, tests: readonly Test[]) => tests.every((test) => test(line));

const passedLines = (block: Block, tests: readonly Test[]): readonly LogLine[] => {
  if (tests.length === 0) return block.lines;
  if (block.passed?.tests !== tests)
    block.passed = { tests, lines: block.lines.filter((line) => passes(line, tests)) };
  return block.passed.lines;
};

const joined = (parts: readonly (readonly LogLine[])[]) => ([] as LogLine[]).concat(...parts);

const noLines: readonly LogLine[] = [];

const factsOf = (blocks: readonly Block[]): LogFacts => ({
  levels: new Set(blocks.flatMap(({ levels }) => [...levels])),
  sources: new Set(blocks.flatMap(({ sources }) => [...sources])),
  firstTime: blocks.find(({ firstTime }) => firstTime !== undefined)?.firstTime,
  lastTime: blocks.findLast(({ lastTime }) => lastTime !== undefined)?.lastTime,
});

export type LogReader = (
  lines: readonly LogLine[],
  filters: readonly GridFilter[],
  query: string,
) => LogReading;

export const createLogReader = (): LogReader => {
  let lines = noLines;
  let blocks: readonly Block[] = [];
  let facts = factsOf(blocks);
  let filters: readonly GridFilter[] = [];
  let tests: readonly Test[] = [];
  let filtered = noLines;
  let query = "";
  let matches = noLines;
  return (nextLines, nextFilters, givenQuery) => {
    const nextQuery = fold(givenQuery.trim());
    const hasNewLines = nextLines !== lines;
    const hasNewFilters = nextFilters !== filters;
    if (hasNewLines) {
      blocks = blocksOf(nextLines, lines, blocks);
      facts = factsOf(blocks);
      lines = nextLines;
    }
    if (hasNewFilters) {
      filters = nextFilters;
      tests = testsOf(filters);
    }
    if (hasNewLines || hasNewFilters)
      filtered =
        tests.length === 0 ? lines : joined(blocks.map((block) => passedLines(block, tests)));
    if (hasNewLines || hasNewFilters || nextQuery !== query) {
      query = nextQuery;
      const found = query === "" ? noLines : joined(blocks.map((block) => findLines(block, query)));
      matches = tests.length === 0 ? found : found.filter((line) => passes(line, tests));
    }
    return { ...facts, filtered, matches };
  };
};
