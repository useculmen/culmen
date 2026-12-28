import { parseAnsi, type AnsiSegment } from "./ansi.ts";
import { dateFormat } from "./date-format.ts";
import { isCompleteFilter, matchesFilter, type FilterField, type GridFilter } from "./filter.ts";
import { findMatches, fold, markPassages } from "./matches.ts";
import { readTime, type MessageTime } from "./message-feed.ts";
import type { logViewerMessages } from "./messages/log-viewer.ts";
import type { TranslateGroup } from "./translate.ts";

export const logLevels = ["trace", "debug", "info", "warn", "error", "fatal"] as const;

export type LogLevel = (typeof logLevels)[number];

export interface LogLine {
  id: string;
  text: string;
  level?: LogLevel | undefined;
  time?: MessageTime | undefined;
  source?: string | undefined;
}

export interface LogPart extends AnsiSegment {
  marked: boolean;
}

export interface LogWords {
  time: (time: MessageTime | undefined) => string;
  level: (level: LogLevel | undefined) => string;
}

export interface LogColumns {
  fields: FilterField[];
  sizes: Record<`--culmen-log-viewer-${"time" | "level" | "source"}-size`, string>;
}

const widestSource = 20;

const lineEnd = /\r?\n$/;

const segmentsOf = ({ text }: LogLine) => parseAnsi(text.replace(lineEnd, ""));

const plainText = (line: LogLine) =>
  line.text.includes("\u001B")
    ? segmentsOf(line)
        .map(({ text }) => text)
        .join("")
    : line.text.replace(lineEnd, "");

const isPlainAscii = (text: string) => !/[^\0-\x7F]/.test(text);

const searched = new WeakMap<LogLine, { text: string; folded: string }>();

const searchText = (line: LogLine) => {
  const known = searched.get(line);
  if (known?.text === line.text) return known.folded;
  const text = plainText(line);
  const folded = isPlainAscii(text) ? text.toLowerCase() : fold(text);
  searched.set(line, { text: line.text, folded });
  return folded;
};

export const searchLog = (lines: readonly LogLine[], query: string): readonly LogLine[] => {
  const wanted = fold(query.trim());
  return wanted === "" ? [] : lines.filter((line) => searchText(line).includes(wanted));
};

const isLogField = (key: string): key is "level" | "source" => key === "level" || key === "source";

export const filterLog = (
  lines: readonly LogLine[],
  filters: readonly GridFilter[],
): readonly LogLine[] => {
  const tests = filters.flatMap((filter) => {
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
  return tests.length === 0 ? lines : lines.filter((line) => tests.every((test) => test(line)));
};

export const logLineParts = (line: LogLine, query: string): readonly LogPart[] => {
  const segments = segmentsOf(line);
  const text = segments.map((segment) => segment.text).join("");
  const found = query.trim() === "" ? [] : findMatches(text, [query]);
  if (found.length === 0) return segments.map((segment) => ({ ...segment, marked: false }));
  const marks = markPassages(text, found);
  const parts: LogPart[] = [];
  let at = 0;
  let left = marks[0]!.text.length;
  for (const segment of segments) {
    let rest = segment.text;
    while (rest !== "") {
      const taken = rest.slice(0, left);
      parts.push({ ...segment, text: taken, marked: marks[at]!.marked });
      rest = rest.slice(taken.length);
      left -= taken.length;
      if (left === 0) {
        at += 1;
        left = marks[at]?.text.length ?? 0;
      }
    }
  }
  return parts;
};

export const logWords = (
  lines: readonly LogLine[],
  t: TranslateGroup<typeof logViewerMessages>,
  { locale, timeZone }: { locale: string | undefined; timeZone: string | undefined },
): LogWords => {
  const first = readTime(lines.find(({ time }) => time !== undefined)?.time);
  const last = readTime(lines.findLast(({ time }) => time !== undefined)?.time);
  const day = dateFormat(locale, { dateStyle: "short", timeZone });
  const hasDays = first && last && day.format(first) !== day.format(last);
  const format = dateFormat(locale, {
    ...(hasDays && { month: "2-digit", day: "2-digit" }),
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hourCycle: "h23",
    timeZone,
  });
  return {
    time: (time) => {
      const read = readTime(time);
      return read ? format.format(read) : "";
    },
    level: (level) => (level ? t(`logViewer.${level}`) : ""),
  };
};

export const logLineText = (line: LogLine, words: LogWords): string =>
  [words.time(line.time), words.level(line.level), line.source, plainText(line)]
    .filter(Boolean)
    .join(" ");

const columnSize = (texts: readonly string[], most = Infinity) => {
  const longest = texts.reduce((length, text) => Math.max(length, text.length), 0);
  return longest === 0 ? "0ch" : `${Math.min(longest, most) + 2}ch`;
};

export const logColumns = (
  lines: readonly LogLine[],
  words: LogWords,
  filters: readonly GridFilter[],
  t: TranslateGroup<typeof logViewerMessages>,
): LogColumns => {
  const levels = new Set<LogLevel>();
  const sources = new Set<string>();
  for (const { level, source } of lines) {
    if (level) levels.add(level);
    if (source) sources.add(source);
  }
  const shownLevels = logLevels.filter((level) => levels.has(level));
  const shownSources = [...sources].toSorted((a, b) => a.localeCompare(b));
  const field = (
    key: "level" | "source",
    values: readonly string[],
    least: number,
    options: (values: ReadonlySet<string>) => NonNullable<FilterField["options"]>,
  ): FilterField[] => {
    const inUse = filters.filter((filter) => filter.key === key);
    if (inUse.length === 0 && values.length < least) return [];
    const offered = new Set([...values, ...inUse.flatMap((filter) => filter.values)]);
    return [
      {
        key,
        label: t(`logViewer.${key}`),
        options: options(offered),
        operators: ["is", "is-not"],
      },
    ];
  };
  return {
    fields: [
      ...field("level", shownLevels, 1, (offered) =>
        logLevels
          .filter((level) => offered.has(level))
          .map((value) => ({ value, label: words.level(value) })),
      ),
      ...field("source", shownSources, 2, (offered) =>
        [...offered].toSorted((a, b) => a.localeCompare(b)),
      ),
    ],
    sizes: {
      "--culmen-log-viewer-time-size": columnSize([
        words.time(lines.find(({ time }) => time !== undefined)?.time),
      ]),
      "--culmen-log-viewer-level-size": columnSize(shownLevels.map(words.level)),
      "--culmen-log-viewer-source-size": columnSize(shownSources, widestSource),
    },
  };
};

export const countNewLines = (
  lines: readonly LogLine[],
  shown: readonly LogLine[],
  leftAt: string | null | undefined,
): number => {
  if (leftAt === undefined) return 0;
  const at = lines.findLastIndex(({ id }) => id === leftAt);
  if (at === -1) return shown.length;
  const arrived = new Set(lines.slice(at + 1).map(({ id }) => id));
  return shown.length - 1 - shown.findLastIndex(({ id }) => !arrived.has(id));
};

export const stepLogMatch = (
  lines: readonly LogLine[],
  matches: readonly LogLine[],
  { from, isCurrent, step }: { from: string | undefined; isCurrent: boolean; step: 1 | -1 },
): LogLine | undefined => {
  if (matches.length === 0) return undefined;
  const start = Math.max(
    0,
    lines.findIndex(({ id }) => id === from),
  );
  const wanted = new Set(matches);
  for (let distance = isCurrent ? 1 : step === 1 ? 0 : 1; distance <= lines.length; distance += 1) {
    const line = lines[(start + step * distance + 2 * lines.length) % lines.length]!;
    if (wanted.has(line)) return line;
  }
  return undefined;
};
