import { bindDrag, createAutoScroll, dragThreshold } from "@ui-sdk/core";
import { fitWidth, type ArrangedColumn, type ColumnRun, type ColumnWidths } from "./arrange.ts";

export const remSize = (element: Element): number =>
  Number.parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize) || 16;

export const measuredWidth = (header: Element): number =>
  header.getBoundingClientRect().width / remSize(header);

export const widthsBefore = (
  headers: readonly HTMLElement[],
  shown: readonly ArrangedColumn[],
  widths: ColumnWidths,
  key: string,
): ColumnWidths => {
  const at = shown.findIndex((column) => column.key === key);
  const measured = shown
    .slice(0, at)
    .flatMap((column, index) =>
      (widths[column.key] ?? column.width) === undefined
        ? [[column.key, Math.round(measuredWidth(headers[index]!) * 100) / 100]]
        : [],
    );
  return { ...widths, ...Object.fromEntries(measured) };
};

export const dropIndex = (
  middles: readonly number[],
  x: number,
  at: number,
  { first, last }: ColumnRun,
): number | null => {
  const passed = middles.filter(
    (middle, index) => index >= first && index <= last && index !== at && middle < x,
  ).length;
  return first + passed === at ? null : first + passed;
};

export const dropSide = (at: number, to: number): "before" | "after" =>
  to < at ? "before" : "after";

const refuse = (event: Event) => event.preventDefault();

const followPress = (
  element: HTMLElement,
  down: PointerEvent,
  { onStart, onMove, onEnd }: Pick<Parameters<typeof bindDrag>[2], "onStart" | "onMove" | "onEnd">,
): (() => void) => {
  const release = () => element.removeEventListener("dragstart", refuse);
  element.addEventListener("dragstart", refuse);
  const stop = bindDrag(element, down, {
    threshold: dragThreshold,
    cancelOnEscape: true,
    ...(onStart && { onStart }),
    onMove,
    onEnd: (event, canceled) => {
      release();
      onEnd(event, canceled);
    },
  });
  return () => {
    release();
    stop();
  };
};

export interface ColumnEdgeDrag {
  column: ArrangedColumn;
  width: number;
  rtl: boolean;
  onWidth: (width: number) => void;
  onEnd: (width: number | null, event: PointerEvent) => void;
}

export const dragColumnEdge = (
  handle: HTMLElement,
  down: PointerEvent,
  { column, width, rtl, onWidth, onEnd }: ColumnEdgeDrag,
): (() => void) => {
  const rem = remSize(handle) * (rtl ? -1 : 1);
  let latest: number | null = null;
  return followPress(handle, down, {
    onMove: ({ x, event }) => {
      event.preventDefault();
      const next = fitWidth(column, width + (x - down.clientX) / rem, width);
      if (next === latest) return;
      latest = next;
      onWidth(next);
    },
    onEnd: (event, canceled) => onEnd(canceled ? null : latest, event),
  });
};

export interface ColumnHeaderDrag {
  headers: () => readonly HTMLElement[];
  at: number;
  run: ColumnRun;
  rtl: boolean;
  scroller: HTMLElement;
  onStart?: () => void;
  onOver: (to: number | null) => void;
  onEnd: (to: number | null, event: PointerEvent) => void;
}

const visibleMiddle = (scroller: HTMLElement) => {
  const { top, bottom } = scroller.getBoundingClientRect();
  return (Math.max(top, 0) + Math.min(bottom, scroller.ownerDocument.defaultView!.innerHeight)) / 2;
};

export const dragColumnHeader = (
  header: HTMLElement,
  down: PointerEvent,
  { headers, at, run, rtl, scroller, onStart, onOver, onEnd }: ColumnHeaderDrag,
): (() => void) => {
  const side = rtl ? -1 : 1;
  let pointer = down.clientX;
  let target: number | null = null;
  const find = () => {
    const middles = headers().map((element) => {
      const { left, width } = element.getBoundingClientRect();
      return (left + width / 2) * side;
    });
    const next = dropIndex(middles, pointer * side, at, run);
    if (next === target) return;
    target = next;
    onOver(next);
  };
  const autoScroll = createAutoScroll({ onScroll: find });
  const stop = followPress(header, down, {
    onStart: () => onStart?.(),
    onMove: ({ x, event }) => {
      event.preventDefault();
      pointer = x;
      autoScroll.update(x, visibleMiddle(scroller));
      find();
    },
    onEnd: (event, canceled) => {
      autoScroll.stop();
      onEnd(canceled ? null : target, event);
    },
  });
  return () => {
    autoScroll.stop();
    stop();
  };
};
