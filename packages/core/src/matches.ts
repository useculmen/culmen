import { passageFinder, type Passage } from "./passages.ts";

export interface MarkedText {
  text: string;
  marked: boolean;
}

const accents =
  /[\u0300-\u036f\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u0610-\u061a\u064b-\u065f\u0670]/g;

const plainLetters: Readonly<Record<string, string>> = { đ: "d", ħ: "h", ł: "l", ø: "o", ς: "σ" };

export const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replaceAll(accents, "")
    .replaceAll(/[đħłøς]/g, (letter) => plainLetters[letter]!);

const foldWithPlaces = (text: string) => {
  let letters = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let at = 0;
  for (const character of text) {
    const end = at + character.length;
    const folded = fold(character);
    if (folded === "" && ends.length > 0) ends[ends.length - 1] = end;
    for (let unit = 0; unit < folded.length; unit += 1) {
      starts.push(at);
      ends.push(end);
    }
    letters += folded;
    at = end;
  }
  return { letters, starts, ends };
};

const joined = (passages: readonly Passage[]): Passage[] => {
  const result: { start: number; end: number }[] = [];
  for (const { start, end } of passages.toSorted((a, b) => a.start - b.start)) {
    const last = result.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else result.push({ start, end });
  }
  return result;
};

export const findMatches = (text: string, query: string | readonly string[]): Passage[] => {
  const wanted = (typeof query === "string" ? query.split(/\s+/) : query)
    .map((part) => fold(part.trim()))
    .filter(Boolean);
  if (wanted.length === 0) return [];
  const { letters, starts, ends } = foldWithPlaces(text);
  return joined(
    wanted.flatMap((part) => {
      const found: Passage[] = [];
      for (let at = letters.indexOf(part); at !== -1; at = letters.indexOf(part, at + part.length))
        found.push({ start: starts[at]!, end: ends[at + part.length - 1]! });
      return found;
    }),
  );
};

export const markPassages = (text: string, passages: readonly Passage[]): MarkedText[] => {
  const find = passageFinder(text);
  const parts: MarkedText[] = [];
  let at = 0;
  for (const { start, end } of joined(passages.flatMap((passage) => find(passage) ?? []))) {
    if (start > at) parts.push({ text: text.slice(at, start), marked: false });
    parts.push({ text: text.slice(start, end), marked: true });
    at = end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), marked: false });
  return parts;
};
