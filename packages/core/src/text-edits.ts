import { editsBetween, type Edit } from "./create-patch.ts";

export interface TextEdit {
  from: number;
  to: number;
  text: string;
}

const startMark = /^(?:[ \t]+|> ?|[-*+][ \t]+|\d+[.)][ \t]+|\[[ xX]\][ \t]+|#{1,6}[ \t]+)/;
const wordOrSign = /[\p{L}\p{M}\p{N}]+|\s|./gsu;
const word = /^[\p{L}\p{M}\p{N}]+$/u;

const isInPair = (text: string, at: number) =>
  at > 0 && at < text.length && text.codePointAt(at - 1)! > 0xffff;

const trimmed = (old: string, edit: TextEdit): TextEdit => {
  const { from, to, text } = edit;
  const removed = old.slice(from, to);
  if (!word.test(removed) || !word.test(text)) return edit;
  const shortest = Math.min(removed.length, text.length);
  let start = 0;
  while (start < shortest && removed[start] === text[start]) start += 1;
  if (isInPair(removed, start) || isInPair(text, start)) start -= 1;
  let end = 0;
  while (end < shortest - start && removed.at(-1 - end) === text.at(-1 - end)) end += 1;
  if (isInPair(removed, removed.length - end) || isInPair(text, text.length - end)) end -= 1;
  return { from: from + start, to: to - end, text: text.slice(start, text.length - end) };
};

const runsIn = (edits: readonly Edit[], isAnchor: (piece: string) => boolean): TextEdit[] => {
  const runs: TextEdit[] = [];
  let at = 0;
  let kept = "";
  let isOpen = false;
  for (const [sign, piece] of edits) {
    if (sign === " ") {
      if (isAnchor(piece)) isOpen = false;
      kept += piece;
      at += piece.length;
      continue;
    }
    if (isOpen) runs.at(-1)!.text += kept;
    else runs.push({ from: at, to: at, text: "" });
    kept = "";
    isOpen = true;
    const run = runs.at(-1)!;
    if (sign === "+") run.text += piece;
    else at += piece.length;
    run.to = at;
  }
  return runs;
};

const hasWords = (line: string) => /[\p{L}\p{N}]/u.test(line);
const always = () => true;

const piecesOf = (text: string) =>
  linesOf(text).flatMap((line) => {
    const marks: string[] = [];
    let rest = line;
    for (let mark = startMark.exec(rest); mark; mark = startMark.exec(rest)) {
      marks.push(mark[0]);
      rest = rest.slice(mark[0].length);
    }
    return [...marks, ...(rest.match(wordOrSign) ?? [])];
  });

const linesOf = (text: string) => text.match(/[^\n]*\n|[^\n]+/g) ?? [];

const asWholeLines = (before: string, edits: readonly TextEdit[]): TextEdit[] =>
  edits.map((edit, index) => {
    const { from, to, text } = edit;
    if (from !== to || !text.includes("\n")) return edit;
    const first = edits[index - 1]?.to ?? 0;
    const last = edits[index + 1]?.from ?? before.length;
    const { length } = text;
    let start = 0;
    while (from + start > first && before[from + start - 1] === text.at(-1 - (-start % length)))
      start -= 1;
    for (let by = start; from + by <= last; by += 1) {
      const at = from + by;
      const split = ((by % length) + length) % length;
      const moved = text.slice(split) + text.slice(0, split);
      if (moved.endsWith("\n") && (at === 0 || before[at - 1] === "\n"))
        return { from: at, to: at, text: moved };
      if (before[at] !== moved[0]) break;
    }
    return edit;
  });

const changedLines = (before: string, after: string) => {
  const shortest = Math.min(before.length, after.length);
  let from = 0;
  while (from < shortest && before.charCodeAt(from) === after.charCodeAt(from)) from += 1;
  from = from === 0 ? 0 : before.lastIndexOf("\n", from - 1) + 1;
  let same = 0;
  let kept = 0;
  while (
    same < shortest - from &&
    before.charCodeAt(before.length - 1 - same) === after.charCodeAt(after.length - 1 - same)
  ) {
    if (before.charCodeAt(before.length - 1 - same) === 10) kept = same;
    same += 1;
  }
  return { from, to: before.length - kept, end: after.length - kept };
};

export const textEdits = (before: string, after: string): TextEdit[] => {
  if (before === after) return [];
  const { from, to, end } = changedLines(before, after);
  const edits = changedPieces(before.slice(from, to), after.slice(from, end));
  return asWholeLines(
    before,
    edits.map((edit) => ({ ...edit, from: edit.from + from, to: edit.to + from })),
  );
};

const changedPieces = (before: string, after: string): TextEdit[] =>
  runsIn(editsBetween(linesOf(before), linesOf(after)), hasWords).flatMap(({ from, to, text }) => {
    const old = before.slice(from, to);
    return runsIn(editsBetween(piecesOf(old), piecesOf(text)), always).map((edit) => {
      const { from: start, to: end, text: added } = trimmed(old, edit);
      return { from: from + start, to: from + end, text: added };
    });
  });

export const moveOffset = (offset: number, before: string, after: string): number => {
  let shift = 0;
  for (const { from, to, text } of textEdits(before, after)) {
    if (from > offset) break;
    if (to > offset) {
      const into = Math.min(offset - from, text.length);
      return from + shift + (isInPair(text, into) ? into - 1 : into);
    }
    const isTypedAfter = from === offset && !text.endsWith("\n");
    if (!isTypedAfter) shift += text.length - (to - from);
  }
  return offset + shift;
};

const besideRemoved = (
  { from, to, text }: TextEdit,
  before: string,
  removals: readonly TextEdit[],
): TextEdit => {
  const removal = from === to && removals.find((run) => run.from < from && from < run.to);
  if (!removal) return { from, to, text };
  const start = before.slice(removal.from, from);
  if (text.endsWith(start))
    return {
      from: removal.from,
      to: removal.from,
      text: start + text.slice(0, text.length - start.length),
    };
  const end = before.slice(from, removal.to);
  return text.startsWith(end)
    ? { from: removal.to, to: removal.to, text: text.slice(end.length) + end }
    : { from, to, text };
};

export const moveEdits = (edits: readonly TextEdit[], before: string, live: string): TextEdit[] => {
  if (before === live) return [...edits];
  const places: (number | undefined)[] = [];
  let shift = 0;
  let read = 0;
  for (const edit of textEdits(before, live)) {
    const { from, to, text } = besideRemoved(edit, before, edits);
    while (read < from) places.push(read++ + shift);
    while (read < to) {
      places.push(undefined);
      read += 1;
    }
    shift += text.length - (to - from);
  }
  while (read < before.length) places.push(read++ + shift);

  return edits.flatMap(({ from, to, text }) => {
    const last = places.slice(0, from).findLast((place) => place !== undefined);
    const start = last === undefined ? 0 : last + 1;
    const moved: TextEdit[] = [{ from: start, to: start, text }];
    for (const place of places.slice(from, to)) {
      if (place === undefined) continue;
      const run = moved.at(-1)!;
      if (run.to === place) run.to += 1;
      else moved.push({ from: place, to: place + 1, text: "" });
    }
    return moved;
  });
};

export const redoChange = (before: string, after: string, live: string): string => {
  let text = live;
  for (const { from, to, text: added } of moveEdits(
    textEdits(before, after),
    before,
    live,
  ).toReversed())
    text = text.slice(0, from) + added + text.slice(to);
  return text;
};
