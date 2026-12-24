export interface Passage {
  start: number;
  end: number;
  quote?: string;
}

export interface PassageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Piece {
  node: Text;
  start: number;
  end: number;
  isAfterBreak: boolean;
}

const spaces = /\s+/g;

const lettersOf = (text: string) => text.replaceAll(spaces, "");

const placesOf = (text: string) => {
  const places: number[] = [];
  for (const { 0: word, index } of text.matchAll(/\S+/g))
    for (let offset = 0; offset < word.length; offset += 1) places.push(index + offset);
  return places;
};

export interface QuotedPassage {
  quote: string;
  before?: string;
  after?: string;
}

const longQuote = 32;

const countSame = (length: number, isSame: (index: number) => boolean) => {
  let count = 0;
  while (count < length && isSame(count)) count += 1;
  return count;
};

export const quoteFinder = (
  text: string,
): ((passage: QuotedPassage) => { start: number; end: number } | null) => {
  const letters = lettersOf(text);
  const places = placesOf(text);
  return ({ quote, before = "", after = "" }) => {
    const wanted = lettersOf(quote);
    if (wanted === "") return null;
    const lead = lettersOf(before);
    const trail = lettersOf(after);
    const around = lead.length + trail.length;
    let best = { at: -1, same: -1, isSure: false };
    let isTied = false;
    let count = 0;
    for (let at = letters.indexOf(wanted); at !== -1; at = letters.indexOf(wanted, at + 1)) {
      const end = at + wanted.length;
      const ahead = countSame(
        lead.length,
        (index) => letters[at - 1 - index] === lead.at(-1 - index),
      );
      const behind = countSame(trail.length, (index) => letters[end + index] === trail[index]);
      const same = ahead + behind;
      const isSure = around > 0 && ahead * 2 >= lead.length && behind * 2 >= trail.length;
      isTied = same === best.same || (isTied && same < best.same);
      if (same > best.same) best = { at, same, isSure };
      count += 1;
    }
    const isOnlyOne = count === 1 && (around === 0 || wanted.length >= longQuote);
    return !isTied && (best.isSure || isOnlyOne)
      ? { start: places[best.at]!, end: places[best.at + wanted.length - 1]! + 1 }
      : null;
  };
};

export const passageFinder = (text: string): ((passage: Passage) => Passage | null) => {
  let squeezed: { letters: string; places: readonly number[] } | undefined;
  return (passage) => {
    const { start, end, quote } = passage;
    const wanted = lettersOf(quote ?? "");
    if (wanted === "")
      return start >= 0 && start < end && end <= text.length ? { ...passage } : null;
    if (lettersOf(text.slice(start, end)) === wanted) return { ...passage };
    squeezed ??= { letters: lettersOf(text), places: placesOf(text) };
    const { letters, places } = squeezed;
    let nearest: Passage | null = null;
    for (let at = letters.indexOf(wanted); at !== -1; at = letters.indexOf(wanted, at + 1)) {
      const found = places[at]!;
      if (nearest && Math.abs(found - start) >= Math.abs(nearest.start - start)) break;
      nearest = { ...passage, start: found, end: places[at + wanted.length - 1]! + 1 };
    }
    return nearest;
  };
};

const piecesOf = (root: Element): Piece[] => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const pieces: Piece[] = [];
  let start = 0;
  let isAfterBreak = false;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!(node instanceof Text)) {
      isAfterBreak ||= node.nodeName === "BR";
      continue;
    }
    const end = start + node.data.length;
    pieces.push({ node, start, end, isAfterBreak });
    start = end;
    isAfterBreak = false;
  }
  return pieces;
};

const piecesIn = (root: Element, { start, end }: Passage) =>
  piecesOf(root)
    .filter((piece) => piece.start < end && piece.end > start)
    .map((piece) => ({
      ...piece,
      from: Math.max(start - piece.start, 0),
      to: Math.min(end, piece.end) - piece.start,
    }));

export const passageRanges = (root: Element, passage: Passage): Range[] =>
  piecesIn(root, passage).map(({ node, from, to }) => {
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    return range;
  });

const blockOf = (node: Node, root: Element): Element => {
  let element = node.parentElement!;
  while (element !== root && /^(inline|contents)/.test(getComputedStyle(element).display))
    element = element.parentElement!;
  return element;
};

const quoteOf = (root: Element, passage: Passage) => {
  let block: Element | undefined;
  return piecesIn(root, passage)
    .map(({ node, from, to, isAfterBreak }) => {
      const before = block;
      block = blockOf(node, root);
      const isApart = before !== undefined && (isAfterBreak || before !== block);
      return `${isApart ? "\n" : ""}${node.data.slice(from, to)}`;
    })
    .join("")
    .replaceAll(spaces, " ");
};

const trimmed = (text: string, { start, end }: Passage): Passage | null => {
  const part = text.slice(start, end);
  return part.trim() === ""
    ? null
    : { start: end - part.trimStart().length, end: start + part.trimEnd().length };
};

export const passageOf = (root: Element, range: Range): Passage | null => {
  const inside = document.createRange();
  inside.selectNodeContents(root);
  if (range.compareBoundaryPoints(Range.START_TO_START, inside) > 0)
    inside.setStart(range.startContainer, range.startOffset);
  if (range.compareBoundaryPoints(Range.END_TO_END, inside) < 0)
    inside.setEnd(range.endContainer, range.endOffset);
  if (inside.collapsed || !root.contains(inside.commonAncestorContainer)) return null;
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(inside.startContainer, inside.startOffset);
  const start = before.toString().length;
  const passage = trimmed(root.textContent, { start, end: start + inside.toString().length });
  return passage && { ...passage, quote: quoteOf(root, passage) };
};

export const passageBlocks = (root: Element): Passage[] => {
  const blocks: { element: Element; start: number; end: number }[] = [];
  for (const { node, start, end } of piecesOf(root)) {
    if (node.data.trim() === "") continue;
    const element = blockOf(node, root);
    const last = blocks.at(-1);
    if (last?.element === element) last.end = end;
    else blocks.push({ element, start, end });
  }
  return blocks.flatMap((block) => trimmed(root.textContent, block) ?? []);
};

export const selectPassage = (root: Element, passage: Passage): void => {
  const ranges = passageRanges(root, passage);
  const first = ranges[0];
  const last = ranges.at(-1);
  if (first && last)
    getSelection()?.setBaseAndExtent(
      first.startContainer,
      first.startOffset,
      last.endContainer,
      last.endOffset,
    );
};

const edges = ({ left, top, right, bottom }: DOMRect) => ({ left, top, right, bottom });

export const passageBoxes = (
  root: Element,
  passage: Passage,
  origin: Element = root,
): PassageBox[] => {
  const from = origin.getBoundingClientRect();
  return passageRanges(root, passage).flatMap((range) => {
    const clips: DOMRect[] = [];
    for (
      let element = range.startContainer.parentElement;
      element && element !== root.parentElement;
      element = element.parentElement
    )
      if (getComputedStyle(element).overflow !== "visible")
        clips.push(element.getBoundingClientRect());
    return [...range.getClientRects()].flatMap((rect) => {
      const { left, top, right, bottom } = clips.reduce(
        (box, clip) => ({
          left: Math.max(box.left, clip.left),
          top: Math.max(box.top, clip.top),
          right: Math.min(box.right, clip.right),
          bottom: Math.min(box.bottom, clip.bottom),
        }),
        edges(rect),
      );
      return right > left && bottom > top
        ? [{ x: left - from.left, y: top - from.top, width: right - left, height: bottom - top }]
        : [];
    });
  });
};

const distance = (start: number, end: number, from: number, to: number) =>
  start >= from && end <= to ? 0 : (start + end - from - to) / 2;

export const scrollToPassage = (root: Element, passage: Passage): void => {
  const range = passageRanges(root, passage).find(({ startContainer, startOffset, endOffset }) =>
    (startContainer as Text).data.slice(startOffset, endOffset).trim(),
  );
  const page = document.scrollingElement;
  for (
    let element = range?.startContainer.parentElement ?? null;
    element;
    element = element.parentElement
  ) {
    const isPage = element === page;
    if (!isPage && !/auto|scroll/.test(getComputedStyle(element).overflow)) continue;
    const { left, top, right, bottom } = range!.getClientRects()[0] ?? new DOMRect();
    const box = isPage
      ? new DOMRect(0, 0, innerWidth, innerHeight)
      : element.getBoundingClientRect();
    element.scrollBy({
      left: distance(left, right, box.left, box.right),
      top: distance(top, bottom, box.top, box.bottom),
      behavior: "instant",
    });
  }
};
