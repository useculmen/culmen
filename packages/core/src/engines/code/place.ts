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

const rectAt = (area: HTMLTextAreaElement, offset: number): DOMRect => {
  const { line, column } = lineAt(area.value, offset);
  const row = layerOf(area)?.children[line];
  if (!row) return area.getBoundingClientRect();
  const texts = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let left = column;
  range.selectNodeContents(row);
  range.collapse(true);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    if (left <= text.length) {
      range.setStart(text, left);
      range.collapse(true);
      break;
    }
    left -= text.length;
  }
  const rect = range.getClientRects()[0];
  if (rect) return rect;
  const { left: x, top, height } = row.getBoundingClientRect();
  const { paddingInlineStart, lineHeight } = getComputedStyle(row);
  const oneLine = Number.parseFloat(lineHeight) || height;
  return new DOMRect(x + Number.parseFloat(paddingInlineStart), top, 0, oneLine);
};

const gap = 4;
const edge = 8;

const boxOf = (area: HTMLTextAreaElement) => area.parentElement!.parentElement!;

export const showCaret = (area: HTMLTextAreaElement) => {
  const box = boxOf(area);
  const caret = rectAt(area, area.selectionEnd);
  const { top, bottom, left, right } = box.getBoundingClientRect();
  if (caret.bottom > bottom - edge) box.scrollTop += caret.bottom - bottom + edge;
  else if (caret.top < top + edge) box.scrollTop -= top - caret.top + edge;
  if (caret.right > right - edge) box.scrollLeft += caret.right - right + edge;
  else if (caret.left < left + edge) box.scrollLeft -= left - caret.left + box.clientWidth / 4;
};

export const placeList = (
  list: HTMLElement,
  area: HTMLTextAreaElement,
  offset: number,
): boolean => {
  const caret = rectAt(area, offset);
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
