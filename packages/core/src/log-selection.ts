import { letterOf } from "./letter-key.ts";
import { hasCommandKey } from "./prompt-keys.ts";

export interface LogSelectionOptions {
  lines: () => readonly { id: string }[];
  textAt: (index: number) => string;
  onHold: (keys: readonly string[]) => void;
  onSelect: (event: Event) => void;
}

export interface LogSelection {
  linesChanged: (lines: readonly { id: string }[]) => void;
  dispose: () => void;
}

interface SelectionEnd {
  index: number;
  row: Element | undefined;
}

const rowSelector = "[aria-posinset]";

const indexOf = (row: Element) => Number(row.getAttribute("aria-posinset")) - 1;

export const watchLogSelection = (
  list: HTMLElement,
  { lines, textAt, onHold, onSelect }: LogSelectionOptions,
): LogSelection => {
  const page = list.ownerDocument;
  let held: readonly string[] = [];
  let seen: readonly { id: string }[] = [];
  let disposed = false;

  const hold = (indexes: readonly number[]) => {
    const all = lines();
    const keys = [...new Set(indexes.flatMap((index) => all[index]?.id ?? []))];
    seen = keys.length > 0 ? all : [];
    if (keys.length === held.length && keys.every((key, at) => key === held[at])) return;
    held = keys;
    onHold(keys);
  };

  const endAt = (node: Node, offset: number, side: "start" | "end"): SelectionEnd => {
    const outer = side === "start" ? 0 : lines().length - 1;
    if (!list.contains(node)) return { index: outer, row: undefined };
    const row = (node instanceof Element ? node : node.parentElement)?.closest(rowSelector);
    if (row && list.contains(row)) return { index: indexOf(row), row };
    const beside = node.childNodes[side === "start" ? offset : offset - 1];
    const isRow = beside instanceof Element && beside.matches(rowSelector);
    return { index: isRow ? indexOf(beside) : outer, row: undefined };
  };

  const selected = () => {
    const selection = page.getSelection();
    if (!selection || selection.isCollapsed || !list.contains(selection.anchorNode))
      return undefined;
    const range = selection.getRangeAt(0);
    return {
      selection,
      range,
      start: endAt(range.startContainer, range.startOffset, "start"),
      end: endAt(range.endContainer, range.endOffset, "end"),
    };
  };

  const endInLastRow = () => {
    const found = selected();
    if (!found) return;
    const { selection, range, start, end } = found;
    const isPastRow = !end.row && range.endOffset === 0 && start.index === end.index;
    if (!start.row || !isPastRow || selection.anchorNode !== range.startContainer) return;
    selection.extend(start.row, start.row.childNodes.length);
  };

  const onSelectionChange = (event: Event) => {
    endInLastRow();
    const found = selected();
    hold(found ? [found.start, found.end].flatMap(({ row, index }) => (row ? [index] : [])) : []);
    if (found) onSelect(event);
  };

  const onCopy = (event: ClipboardEvent) => {
    const inField = event.target instanceof Element && event.target.closest("input, textarea");
    const found = selected();
    if (!found || inField || event.defaultPrevented || !event.clipboardData) return;
    const { range, start, end } = found;
    const textOf = (index: number) => {
      const first = index === start.index ? start.row : undefined;
      const last = index === end.index ? end.row : undefined;
      const row = first ?? last;
      if (!row) return textAt(index);
      const part = range.cloneRange();
      if (!first) part.setStart(row, 0);
      if (!last) part.setEnd(row, row.childNodes.length);
      return part.toString();
    };
    const count = Math.max(0, end.index - start.index + 1);
    const text = Array.from({ length: count }, (_, at) => textOf(start.index + at)).join("\n");
    event.clipboardData.setData("text/plain", text);
    event.preventDefault();
  };

  const rowAt = (index: number) => list.querySelector(`[aria-posinset="${index + 1}"]`);

  const onKeyDown = (event: KeyboardEvent) => {
    if (letterOf(event) !== "a" || !hasCommandKey(event)) return;
    const end = lines().length - 1;
    if (event.shiftKey || event.altKey || event.target !== list || end < 0) return;
    event.preventDefault();
    onSelect(event);
    hold([0, end]);
    const last = rowAt(end)!;
    page.getSelection()?.setBaseAndExtent(rowAt(0)!, 0, last, last.childNodes.length);
  };

  const keepEnds = (all: readonly { id: string }[]) => {
    if (disposed || held.length === 0) return;
    const before = seen;
    const indexes = new Map(all.map(({ id }, index) => [id, index]));
    seen = all;
    if (held.every((key) => indexes.has(key))) return;
    const selection = page.getSelection();
    if (!selection || selection.rangeCount === 0 || !list.contains(selection.anchorNode)) return;
    const range = selection.getRangeAt(0);
    const isBackward =
      selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset;
    const { startContainer, startOffset, endContainer, endOffset } = range;
    const nearest = (key: string, step: 1 | -1) => {
      let at = before.findIndex(({ id }) => id === key);
      if (at === -1) return step === 1 ? 0 : -1;
      while (before[at] && !indexes.has(before[at]!.id)) at += step;
      return indexes.get(before[at]?.id ?? "") ?? (step === 1 ? all.length : -1);
    };
    const [first, last] = [held[0]!, held.at(-1)!];
    const startsOutside = !list.contains(startContainer);
    const endsOutside = !list.contains(endContainer);
    const to = endsOutside ? all.length - 1 : nearest(last, -1);
    const from = startsOutside ? 0 : nearest(first, 1);
    if (from > to) {
      selection.removeAllRanges();
      hold([]);
      return;
    }
    hold([...(startsOutside ? [] : [from]), ...(endsOutside ? [] : [to])]);
    const start =
      startsOutside || indexes.has(first)
        ? ([startContainer, startOffset] as const)
        : ([rowAt(from)!, 0] as const);
    const end =
      endsOutside || indexes.has(last)
        ? ([endContainer, endOffset] as const)
        : ([rowAt(to)!, rowAt(to)!.childNodes.length] as const);
    const [anchor, focus] = isBackward ? [end, start] : [start, end];
    selection.setBaseAndExtent(...anchor, ...focus);
  };

  page.addEventListener("selectionchange", onSelectionChange);
  page.addEventListener("copy", onCopy);
  list.addEventListener("keydown", onKeyDown);
  return {
    linesChanged: (next) => {
      if (held.length > 0) queueMicrotask(() => keepEnds(next));
    },
    dispose: () => {
      disposed = true;
      page.removeEventListener("selectionchange", onSelectionChange);
      page.removeEventListener("copy", onCopy);
      list.removeEventListener("keydown", onKeyDown);
    },
  };
};

export const isFindKey = (event: KeyboardEvent): boolean =>
  letterOf(event) === "f" && hasCommandKey(event) && !event.shiftKey && !event.altKey;
