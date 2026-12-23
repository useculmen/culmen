import { promptLength, type PromptValue } from "./prompt.ts";

export const promptFormats = [
  "bold",
  "italic",
  "strikethrough",
  "code",
  "link",
  "list",
  "list-numbers",
  "quote",
] as const;

export type PromptFormat = (typeof promptFormats)[number];

export interface PromptRange {
  start: number;
  end: number;
}

export interface PromptEdit {
  range: PromptRange;
  content: PromptValue;
  selection: PromptRange;
}

const marks = { bold: "**", italic: "_", strikethrough: "~~", code: "`" } as const;

const quoteMark = /^> /;

const listMark = /^(?:[-*]|\d+\.) /;

const lineMarks = /^(?:> )?(?:(?:[-*]|\d+\.) )?/;

const address = "https://";

const flat = (value: PromptValue) =>
  value.map((segment) => (typeof segment === "string" ? segment : "\uFFFC")).join("");

const cut = (value: PromptValue, start: number, end: number): PromptValue => {
  const parts: PromptValue[number][] = [];
  let at = 0;
  for (const segment of value) {
    const length = typeof segment === "string" ? segment.length : 1;
    const from = Math.max(start - at, 0);
    const to = Math.min(end - at, length);
    if (from < to) parts.push(typeof segment === "string" ? segment.slice(from, to) : segment);
    at += length;
  }
  return parts;
};

const wrap = (value: PromptValue, { start, end }: PromptRange, mark: string): PromptEdit => {
  const text = flat(value);
  const size = mark.length;
  const around =
    start >= size && text.slice(start - size, start) === mark && text.startsWith(mark, end);
  if (around)
    return {
      range: { start: start - size, end: end + size },
      content: cut(value, start, end),
      selection: { start: start - size, end: end - size },
    };
  const chosen = text.slice(start, end);
  if (chosen.length >= 2 * size && chosen.startsWith(mark) && chosen.endsWith(mark))
    return {
      range: { start, end },
      content: cut(value, start + size, end - size),
      selection: { start, end: end - 2 * size },
    };
  return {
    range: { start, end },
    content: [mark, ...cut(value, start, end), mark],
    selection: { start: start + size, end: end + size },
  };
};

const afterMarks = (text: string, at: number) => {
  const opens = at === 0 ? 0 : text.lastIndexOf("\n", at - 1) + 1;
  return Math.max(at, opens + lineMarks.exec(text.slice(opens))![0].length);
};

const linesWithText = (text: string, { start, end }: PromptRange): PromptRange[] => {
  const found: PromptRange[] = [];
  let at = start;
  for (const line of text.slice(start, end).split("\n")) {
    const finish = at + line.length;
    const from = afterMarks(text, at);
    const chosen = text.slice(from, Math.max(from, finish));
    if (chosen.trim() !== "")
      found.push({
        start: finish - chosen.trimStart().length,
        end: from + chosen.trimEnd().length,
      });
    at = finish + 1;
  }
  return found;
};

const wrapLines = (
  value: PromptValue,
  chosen: readonly PromptRange[],
  mark: string,
): PromptEdit => {
  const text = flat(value);
  const size = mark.length;
  const parts = chosen.map(({ start, end }) => ({
    start: text.slice(0, start).endsWith(mark) ? start - size : start,
    end: text.startsWith(mark, end) ? end + size : end,
  }));
  const isWrapped = ({ start, end }: PromptRange) =>
    end - start >= 2 * size && text.startsWith(mark, start) && text.slice(0, end).endsWith(mark);
  const range = { start: parts[0]!.start, end: parts.at(-1)!.end };
  const inside = { start: range.start + size, end: range.end - size };
  const remove = parts.every(isWrapped);
  const isOneSpan = isWrapped(range) && !text.slice(inside.start, inside.end).includes(mark);
  const content = isOneSpan
    ? cut(value, inside.start, inside.end)
    : parts.flatMap((part, index) => {
        const between = index === 0 ? [] : cut(value, parts[index - 1]!.end, part.start);
        if (remove) return [...between, ...cut(value, part.start + size, part.end - size)];
        const added = isWrapped(part) ? "" : mark;
        return [...between, added, ...cut(value, part.start, part.end), added];
      });
  return {
    range,
    content,
    selection: { start: range.start, end: range.start + promptLength(content) },
  };
};

const link = (value: PromptValue, { start, end }: PromptRange): PromptEdit => {
  const label = start + 1;
  const target = end + 3 + address.length;
  return {
    range: { start, end },
    content: ["[", ...cut(value, start, end), `](${address})`],
    selection: start === end ? { start: label, end: label } : { start: target, end: target },
  };
};

const lines = (
  value: PromptValue,
  { start, end }: PromptRange,
  prefix: (index: number) => string,
  own: RegExp,
  replaced: RegExp,
): PromptEdit => {
  const text = flat(value);
  const first = text.lastIndexOf("\n", start - 1) + 1;
  const last = text.indexOf("\n", end > start && text[end - 1] === "\n" ? end - 1 : end);
  const range = { start: start === 0 ? 0 : first, end: last === -1 ? text.length : last };
  const rows: { at: number; kept: string; text: string }[] = [];
  let at = range.start;
  for (const row of text.slice(range.start, range.end).split("\n")) {
    const kept = own === quoteMark ? "" : (quoteMark.exec(row)?.[0] ?? "");
    rows.push({ at: at + kept.length, kept, text: row.slice(kept.length) });
    at += row.length + 1;
  }
  const filled = rows.filter((row) => row.text.trim() !== "");
  const remove = filled.length > 0 && filled.every((row) => own.test(row.text));
  let count = 0;
  const content = rows.flatMap((row, index) => {
    const known = replaced.exec(row.text)?.[0].length ?? 0;
    const skip = row.text.trim() === "" && filled.length > 0;
    const added = remove || skip ? "" : prefix(count++);
    return [
      `${index > 0 ? "\n" : ""}${row.kept}${added}`,
      ...cut(value, row.at + known, row.at + row.text.length),
    ];
  });
  const finish = range.start + promptLength(content);
  return {
    range,
    content,
    selection: { start: start === end ? finish : range.start, end: finish },
  };
};

export const formatPrompt = (
  value: PromptValue,
  range: PromptRange,
  format: PromptFormat,
): PromptEdit => {
  if (format === "list") return lines(value, range, () => "- ", /^[-*] /, listMark);
  if (format === "list-numbers")
    return lines(value, range, (index) => `${index + 1}. `, /^\d+\. /, listMark);
  if (format === "quote") return lines(value, range, () => "> ", quoteMark, quoteMark);
  const chosen = linesWithText(flat(value), range);
  const [first, second] = chosen;
  if (format === "link")
    return link(value, first ? { start: first.start, end: chosen.at(-1)!.end } : range);
  if (second) return wrapLines(value, chosen, marks[format]);
  const caret = afterMarks(flat(value), range.end);
  return wrap(value, first ?? { start: caret, end: caret }, marks[format]);
};
