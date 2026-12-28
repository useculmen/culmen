import { findMatches } from "../../matches.ts";
import { passageFinder, quoteFinder, type QuotedPassage } from "../../passages.ts";

export interface PdfMark extends QuotedPassage {
  id: string;
  page?: number;
}

export type PdfTextItem = { str: string; hasEOL: boolean } | { type: string };

export interface PdfText {
  text: string;
  starts: readonly number[];
}

export interface PdfPassage {
  start: number;
  end: number;
}

export const pdfText = (items: readonly PdfTextItem[]): PdfText => {
  const starts: number[] = [];
  let text = "";
  for (const item of items) {
    if (!("str" in item)) continue;
    starts.push(text.length);
    text += item.str;
    if (item.hasEOL && /\S$/.test(text)) text += "\n";
  }
  return { text, starts };
};

const plain = (text: string) =>
  text
    .replaceAll(/[“”„‟″]/g, '"')
    .replaceAll(/[‘’‚‛′]/g, "'")
    .replaceAll(/[‐‑‒–—−]/g, "-");

const joinWords = (text: string) => text.replaceAll(/[-\u00ad](?=\s*\n)|\u00ad/g, " ");

export const looseLetters = (text: string) => plain(text).replaceAll(/[\s\u00ad-]/g, "");

const readings = [plain, (text: string) => joinWords(plain(text))];

export const findQuote = (
  text: string,
  { quote, before = "", after = "" }: QuotedPassage,
): PdfPassage | null => {
  for (const read of readings) {
    const [page, words] = [read(text), read(quote)];
    if (words.trim() === "") return null;
    const found =
      quoteFinder(page)({ quote: words, before: read(before), after: read(after) }) ??
      passageFinder(page)({ start: 0, end: 0, quote: words });
    if (found) return { start: found.start, end: found.end };
  }
  return null;
};

const wordBreaks = /[-‐\u00ad]\s*\n\s*|\u00ad/g;

export const findWords = (text: string, words: string): PdfPassage[] => {
  const found = findMatches(text.replaceAll("\n", " "), [words]);
  const breaks = [...text.matchAll(wordBreaks)];
  if (breaks.length === 0) return found;
  const placeOf = (at: number) =>
    breaks.reduce((place, { index, 0: gap }) => (index <= place ? place + gap.length : place), at);
  const joined = findMatches(text.replaceAll(wordBreaks, "").replaceAll("\n", " "), [words])
    .map(({ start, end }) => ({ start: placeOf(start), end: placeOf(end - 1) + 1 }))
    .filter(({ start, end }) => !found.some((other) => start < other.end && end > other.start));
  return [...found, ...joined].toSorted((a, b) => a.start - b.start);
};

export const partsOf = ({ text, starts }: PdfText, { start, end }: PdfPassage) =>
  starts.flatMap((from, item) => {
    const to = starts[item + 1] ?? text.length;
    return to > from && from < end && to > start
      ? [{ item, from: Math.max(start - from, 0), to: Math.min(end, to) - from }]
      : [];
  });
