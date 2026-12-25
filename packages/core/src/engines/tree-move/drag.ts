import { bindDrag, bindDragPreview, createAutoScroll, dragThreshold } from "@ui-sdk/core";
import type { DropZone, TreeMoveRequest } from "../reorder/contract.ts";
import { dropZone } from "../reorder/tree.ts";

export interface TreeDragOptions {
  canMove: (item: string) => boolean;
  canOpen: (branch: string) => boolean;
  canPutInside: (item: string, branch: string) => boolean;
  requestFor: (item: string, target: string, zone: DropZone) => TreeMoveRequest | undefined;
  requestForEnd: (item: string) => TreeMoveRequest | undefined;
  onOpen: (branch: string, event: PointerEvent) => void;
  onDrop: (request: TreeMoveRequest, event: PointerEvent) => void;
}

interface Target {
  element: HTMLElement;
  zone: DropZone;
  opens: string | undefined;
  request: TreeMoveRequest | undefined;
}

const restTime = 800;

export const itemAround = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>("[data-item]") : null;

export const rowOf = (element: HTMLElement) => element.firstElementChild as HTMLElement;

const pointerGap = 12;

const previewOf = (row: HTMLElement) => {
  const { left, top, width } = row.getBoundingClientRect();
  const preview = bindDragPreview(row, { x: left - pointerGap, y: top - pointerGap });
  Object.assign(preview.el.style, {
    width: "max-content",
    maxWidth: `${width}px`,
    paddingInline: "var(--culmen-space-3)",
  });
  return preview;
};

const isControl = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("a[href], button, input, select, textarea, [contenteditable]") !== null;

const keepPointer = (event: DragEvent) => {
  if (itemAround(event.target) && !isControl(event.target)) event.preventDefault();
};

export const watchTreeDrag = (
  root: HTMLElement,
  { canMove, canOpen, canPutInside, requestFor, requestForEnd, onOpen, onDrop }: TreeDragOptions,
) => {
  let stop: (() => void) | undefined;

  const start = (down: PointerEvent) => {
    const dragged = itemAround(down.target);
    if (!dragged || down.button !== 0 || !down.isPrimary || down.pointerType === "touch") return;
    if (down.defaultPrevented || isControl(down.target)) return;
    const item = dragged.dataset["item"]!;
    if (!canMove(item)) return;
    let preview: ReturnType<typeof bindDragPreview> | undefined;
    let over: Target | undefined;
    let rest: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let last = down;

    const targetAt = ({ clientX, clientY }: PointerEvent): Target | undefined => {
      const area = root.getBoundingClientRect();
      if (clientX < area.left || clientX > area.right || clientY < area.top) return undefined;
      const hit = document.elementFromPoint(clientX, clientY);
      const element = root.contains(hit) ? itemAround(hit) : null;
      const isBelow = clientY >= area.bottom || (hit !== null && root.contains(hit));
      if (!element)
        return isBelow
          ? { element: root, zone: "after", opens: undefined, request: requestForEnd(item) }
          : undefined;
      if (dragged.contains(element)) return undefined;
      const target = element.dataset["item"]!;
      const row = rowOf(element).getBoundingClientRect();
      const isClosed = canOpen(target);
      const takesInside = canPutInside(item, target);
      const zone = dropZone(clientY - row.top, row.height, takesInside || isClosed);
      const request = zone !== "inside" || takesInside ? requestFor(item, target, zone) : undefined;
      return { element, zone, opens: zone === "inside" && isClosed ? target : undefined, request };
    };

    const mark = (next: Target | undefined) => {
      const isSame =
        next?.element === over?.element && next?.zone === over?.zone && next?.opens === over?.opens;
      if (!isSame) {
        clearTimeout(rest);
        over?.element.removeAttribute("data-drop");
        const opens = next?.opens;
        if (opens !== undefined) rest = setTimeout(() => onOpen(opens, last), restTime);
      }
      over = next;
      if (next?.request) next.element.setAttribute("data-drop", next.zone);
      else next?.element.removeAttribute("data-drop");
    };

    const follow = () => {
      if (preview) mark(targetAt(last));
    };

    const keepUp = () => {
      follow();
      frame = requestAnimationFrame(keepUp);
    };

    const scroller = createAutoScroll({ onScroll: follow });

    const finish = () => {
      clearTimeout(rest);
      cancelAnimationFrame(frame);
      scroller.stop();
      preview?.remove();
      preview = undefined;
      dragged.removeAttribute("data-dragging");
      over?.element.removeAttribute("data-drop");
      over = undefined;
    };

    stop?.();
    const release = bindDrag(root, down, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: () => {
        dragged.setAttribute("data-dragging", "");
        preview = previewOf(rowOf(dragged));
        keepUp();
      },
      onMove: ({ event }) => {
        last = event;
        preview?.move(event.clientX, event.clientY);
        scroller.update(event.clientX, event.clientY);
        follow();
      },
      onEnd: (event, isCanceled) => {
        const request = preview && !isCanceled ? targetAt(event)?.request : undefined;
        finish();
        if (request) onDrop(request, event);
      },
    });
    stop = () => {
      release();
      finish();
    };
  };

  root.addEventListener("pointerdown", start);
  root.addEventListener("dragstart", keepPointer);
  return () => {
    root.removeEventListener("pointerdown", start);
    root.removeEventListener("dragstart", keepPointer);
    stop?.();
  };
};
