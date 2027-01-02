import type { CodeRun } from "./runs.ts";

const layerOf = (area: HTMLTextAreaElement) => area.nextElementSibling;

export const lineAt = (text: string, offset: number) => {
  const before = text.slice(0, offset);
  const line = before.split("\n").length - 1;
  return { line, column: offset - (before.lastIndexOf("\n") + 1) };
};

export const offsetOf = (text: string, line: number, column: number): number => {
  const lines = text.split("\n");
  const at = Math.min(Math.max(line - 1, 0), lines.length - 1);
  return lines.slice(0, at).reduce((sum, { length }) => sum + length + 1, 0) + column;
};

const placeInLayer = (area: HTMLTextAreaElement, runs: readonly CodeRun[], line: number) => {
  const index = runs.findLastIndex(({ first }) => first <= line);
  const run = runs[index];
  const drawn = layerOf(area)?.children[index];
  if (!run || !drawn) return undefined;
  const at = line - run.first;
  if (drawn.firstElementChild) {
    const row = drawn.children[at];
    return row && { row, before: 0, emptyLines: 0, isEmpty: false };
  }
  const above = run.lines.slice(0, at);
  const before = above.reduce((sum, { text }) => sum + text.length + 1, 0);
  return {
    row: drawn,
    before,
    emptyLines: at - 1 - above.findLastIndex(({ text }) => text !== ""),
    isEmpty: run.lines[at]?.text === "",
  };
};

const caretIn = (row: Element, offset: number): DOMRect | undefined => {
  const texts = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let left = offset;
  while (left >= 0 && texts.nextNode()) {
    const text = texts.currentNode as Text;
    if (left <= text.length) {
      range.setStart(text, left);
      range.collapse(true);
      return range.getClientRects()[0];
    }
    left -= text.length;
  }
  return undefined;
};

const rectAt = (area: HTMLTextAreaElement, runs: readonly CodeRun[], offset: number): DOMRect => {
  const { line, column } = lineAt(area.value, offset);
  const place = placeInLayer(area, runs, line);
  if (!place) return area.getBoundingClientRect();
  const { row, before, emptyLines, isEmpty } = place;
  const rect = isEmpty ? undefined : caretIn(row, before + column);
  if (rect) return rect;
  const { left: x, top, height } = row.getBoundingClientRect();
  const { paddingInlineStart, paddingBlockStart, lineHeight } = getComputedStyle(row);
  const oneLine = Number.parseFloat(lineHeight) || height;
  const above = caretIn(row, before - emptyLines - 1)?.bottom;
  return new DOMRect(
    x + Number.parseFloat(paddingInlineStart),
    (above ?? top + Number.parseFloat(paddingBlockStart)) + emptyLines * oneLine,
    0,
    oneLine,
  );
};

const gap = 4;
const edge = 8;

const boxOf = (area: HTMLTextAreaElement) => area.parentElement!.parentElement!;

export const showCaret = (area: HTMLTextAreaElement, runs: readonly CodeRun[]) => {
  const box = boxOf(area);
  const caret = rectAt(area, runs, area.selectionEnd);
  const { top, bottom, left, right } = box.getBoundingClientRect();
  if (caret.bottom > bottom - edge) box.scrollTop += caret.bottom - bottom + edge;
  else if (caret.top < top + edge) box.scrollTop -= top - caret.top + edge;
  if (caret.right > right - edge) box.scrollLeft += caret.right - right + edge;
  else if (caret.left < left + edge) box.scrollLeft -= left - caret.left + box.clientWidth / 4;
};

export const placeList = (
  list: HTMLElement,
  area: HTMLTextAreaElement,
  runs: readonly CodeRun[],
  offset: number,
): boolean => {
  const caret = rectAt(area, runs, offset);
  const box = boxOf(area).getBoundingClientRect();
  if (caret.bottom < box.top || caret.top > box.bottom) return false;
  const view = window.visualViewport;
  const top = view?.offsetTop ?? 0;
  const bottom = top + (view?.height ?? window.innerHeight);
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight;
  const zoom = Math.round((list.getBoundingClientRect().width / list.offsetWidth) * 100) / 100 || 1;
  const below = bottom - caret.bottom - gap - edge;
  const above = caret.top - top - gap - edge;
  const isAbove = below < Math.min(list.scrollHeight, 200) * zoom && above > below;
  const x = Math.min(Math.max(caret.left, edge), width - list.offsetWidth * zoom - edge);
  list.style.setProperty("--available-height", `${Math.max(isAbove ? above : below, 0) / zoom}px`);
  list.style.left = `${Math.max(x, edge) / zoom}px`;
  list.style.top = isAbove ? "auto" : `${(caret.bottom + gap) / zoom}px`;
  list.style.bottom = isAbove ? `${(height - caret.top + gap) / zoom}px` : "auto";
  return true;
};
