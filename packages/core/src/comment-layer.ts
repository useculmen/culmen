import type { Edges } from "./annotations.ts";
import { createElementPlaces, type CommentPlaces } from "./comment-cards.ts";
import type { CommentThread, NewCommentThread, ThreadComment } from "./comments.ts";
import { keepEqual } from "./keep-equal.ts";

export interface CommentTarget {
  id: string;
  label: string;
}

export type CommentLayerThread = Pick<CommentThread, "id" | "target" | "resolved" | "unread"> & {
  comments: readonly Pick<ThreadComment, "author" | "avatar">[];
};

export interface CommentMark<Thread extends CommentLayerThread = CommentLayerThread> {
  target: CommentTarget;
  threads: readonly Thread[];
  isCurrent: boolean;
}

export const commentTarget = (id: string, label: string) => ({
  "data-comment-target": id,
  "data-comment-label": label,
});

const selector = "[data-comment-target]";

const isShown = (element: Element) => element.checkVisibility({ visibilityProperty: true });

const elementsOf = (root: Element) => {
  const found = new Map<string, HTMLElement>();
  for (const element of root.querySelectorAll<HTMLElement>(selector)) {
    const id = element.dataset.commentTarget!;
    if (id !== "" && !found.has(id) && isShown(element)) found.set(id, element);
  }
  return found;
};

const findTarget = (root: Element | null | undefined, id: string | undefined) =>
  id === undefined || !root
    ? undefined
    : [...root.querySelectorAll(`[data-comment-target="${CSS.escape(id)}"]`)].find(isShown);

export const createCommentPlaces = (root: () => Element | null | undefined): CommentPlaces =>
  createElementPlaces(root, (_, target) => findTarget(root(), target));

export const shownThread = (
  threads: readonly Pick<CommentLayerThread, "id">[],
  current: string | null,
  newThread: NewCommentThread | null | undefined,
): string | null =>
  newThread && !threads.some(({ id }) => id === newThread.id) ? newThread.id : current;

export const markTargets = <Thread extends CommentLayerThread>(
  targets: readonly CommentTarget[],
  threads: readonly Thread[],
  current: string | null,
  newThread: NewCommentThread | null | undefined,
): CommentMark<Thread>[] => {
  const shown = shownThread(threads, current, newThread);
  return targets.flatMap((target) => {
    const about = threads.filter(
      (thread) => thread.target === target.id && (!thread.resolved || thread.id === shown),
    );
    const isNew = newThread?.id === shown && newThread?.target === target.id;
    return about.length > 0 || isNew
      ? [{ target, threads: about, isCurrent: isNew || about.some(({ id }) => id === shown) }]
      : [];
  });
};

const everywhere: Edges = {
  left: -Infinity,
  top: -Infinity,
  right: Infinity,
  bottom: Infinity,
};

const overlap = (one: Edges, other: Edges): Edges => ({
  left: Math.max(one.left, other.left),
  top: Math.max(one.top, other.top),
  right: Math.min(one.right, other.right),
  bottom: Math.min(one.bottom, other.bottom),
});

const createClips = (root: Element) => {
  const known = new Map<Element, Edges>([[root, everywhere]]);
  const clipOf = (element: Element): Edges => {
    const last = known.get(element);
    if (last) return last;
    const outer = element.parentElement ? clipOf(element.parentElement) : everywhere;
    const { overflowX, overflowY } = getComputedStyle(element);
    const isOpen = overflowX === "visible" && overflowY === "visible";
    const clip = isOpen ? outer : overlap(outer, element.getBoundingClientRect());
    known.set(element, clip);
    return clip;
  };
  return clipOf;
};

export interface CommentLayerArea {
  root: HTMLElement;
  content: HTMLElement;
  marks: HTMLElement;
}

export interface CommentLayer {
  start: (area: CommentLayerArea) => () => void;
  attach: (id: string, element: HTMLElement) => () => void;
  follow: (isPicking: boolean) => void;
  enter: (pick: HTMLElement) => void;
  move: (event: KeyboardEvent) => void;
}

const isScrollable = (overflow: string) => overflow === "auto" || overflow === "scroll";

const scrollAround = (target: Element, content: Element, { deltaX, deltaY }: WheelEvent) => {
  for (let area: Element | null = target; area && area !== content; area = area.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(area);
    const { scrollLeft, scrollTop } = area;
    area.scrollBy({
      left: isScrollable(overflowX) ? deltaX : 0,
      top: isScrollable(overflowY) ? deltaY : 0,
      behavior: "instant",
    });
    if (area.scrollLeft !== scrollLeft || area.scrollTop !== scrollTop) return true;
  }
  return false;
};

const labelRoom = 32;
const pinRoom = 28;

const isRightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";

const nextIndex = (key: string, at: number, last: number, isMirrored: boolean) => {
  switch (key) {
    case "Home":
      return 0;
    case "End":
      return last;
    case "ArrowDown":
    case isMirrored ? "ArrowLeft" : "ArrowRight":
      return Math.min(at + 1, last);
    case "ArrowUp":
    case isMirrored ? "ArrowRight" : "ArrowLeft":
      return Math.max(at - 1, 0);
    default:
      return undefined;
  }
};

export function createCommentLayer({
  onTargets,
  onEscape,
}: {
  onTargets: (targets: readonly CommentTarget[]) => void;
  onEscape: (event: KeyboardEvent) => void;
}): CommentLayer {
  const placed = new Map<HTMLElement, string>();
  let area: CommentLayerArea | undefined;
  let targets: readonly CommentTarget[] = [];
  let isPicking: boolean | undefined;
  let opener: Element | null = null;
  let stop: HTMLElement | undefined;
  let stopAt = 0;
  let isPlacing = false;
  let frame = 0;

  const picks = () => [
    ...(area?.root.querySelectorAll<HTMLElement>(".culmen-comment-layer__pick") ?? []),
  ];

  const shiftPins = (boxes: readonly { element: HTMLElement; box: Edges | undefined }[]) => {
    const isMirrored = isRightToLeft(area!.root);
    const taken: { x: number; y: number; room: number }[] = [];
    for (const { element, box } of boxes) {
      const pins = element.querySelectorAll(".culmen-comment-layer__pin").length;
      if (!box || pins === 0) continue;
      const x = isMirrored ? box.left : box.right;
      const same = taken.find(
        (corner) => Math.abs(corner.x - x) < pinRoom && Math.abs(corner.y - box.top) < pinRoom / 2,
      );
      const shift = same?.room ?? 0;
      element.style.setProperty("--culmen-comment-layer-shift", `${shift}px`);
      if (same) same.room += pins * pinRoom;
      else taken.push({ x, y: box.top, room: pins * pinRoom });
    }
  };

  const place = () => {
    if (!area || placed.size === 0) return;
    const { root, content, marks } = area;
    const from = marks.getBoundingClientRect();
    const scale = from.width / marks.offsetWidth || 1;
    const isMirrored = isRightToLeft(root);
    const elements = elementsOf(content);
    const clipOf = createClips(content);
    const boxes = Array.from(placed, ([element, id]) => {
      const target = elements.get(id);
      const box = target && overlap(target.getBoundingClientRect(), clipOf(target.parentElement!));
      return { element, box };
    });
    for (const { element, box } of boxes) {
      const isVisible = box !== undefined && box.right > box.left && box.bottom > box.top;
      element.toggleAttribute("data-hidden", !isVisible);
      if (!isVisible) continue;
      const isRight = box.left + box.right > from.left + from.right;
      element.style.left = `${(box.left - from.left) / scale}px`;
      element.style.top = `${(box.top - from.top) / scale}px`;
      element.style.width = `${(box.right - box.left) / scale}px`;
      element.style.height = `${(box.bottom - box.top) / scale}px`;
      element.toggleAttribute("data-label-below", (box.top - from.top) / scale < labelRoom);
      element.toggleAttribute("data-label-end", isRight !== isMirrored);
    }
    shiftPins(boxes);
    const all = picks();
    if (!stop || !all.includes(stop)) {
      const isFocusLost = stop !== undefined && document.activeElement === document.body;
      stop = all[Math.min(stopAt, all.length - 1)];
      if (isPicking && isFocusLost) stop?.focus({ preventScroll: true });
    }
    for (const pick of all) pick.tabIndex = pick === stop ? 0 : -1;
  };

  const placeOnce = () => {
    if (isPlacing) return;
    isPlacing = true;
    queueMicrotask(() => {
      isPlacing = false;
      place();
    });
  };

  const read = () => {
    if (!area) return;
    const next = keepEqual(
      targets,
      Array.from(elementsOf(area.content), ([id, { dataset }]) => ({
        id,
        label: dataset.commentLabel || id,
      })),
    );
    if (next !== targets) {
      targets = next;
      onTargets(targets);
    }
    place();
  };

  const reveal = (element: HTMLElement) => {
    findTarget(area?.content, placed.get(element))?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
    place();
  };

  const revealFocused = ({ target }: FocusEvent) => {
    const mark = (target as Element).closest<HTMLElement>(".culmen-comment-layer__mark");
    if (mark?.hasAttribute("data-hidden")) reveal(mark);
  };

  const scroll = (event: WheelEvent) => {
    if (!area || event.ctrlKey) return;
    const target = findTarget(area.content, placed.get(event.currentTarget as HTMLElement));
    if (target && scrollAround(target, area.content, event)) event.preventDefault();
  };

  const focusFirst = () => {
    place();
    const all = picks();
    const first = all.find((pick) => {
      const { top, bottom } = pick.getBoundingClientRect();
      return !pick.hasAttribute("data-hidden") && bottom > 0 && top < innerHeight;
    });
    const pick = first ?? all[0];
    if (!pick) return;
    if (!first) reveal(pick);
    pick.focus({ preventScroll: true });
  };

  const stopOnEscape = (event: KeyboardEvent) => {
    if (!isPicking || event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    onEscape(event);
  };

  return {
    start(next) {
      area = next;
      const { content, marks } = next;
      const unwatch = createElementPlaces(
        () => content,
        () => null,
      ).watch(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(read);
      });
      document.addEventListener("keydown", stopOnEscape, { capture: true });
      marks.addEventListener("focusin", revealFocused);
      read();
      return () => {
        cancelAnimationFrame(frame);
        unwatch();
        document.removeEventListener("keydown", stopOnEscape, { capture: true });
        marks.removeEventListener("focusin", revealFocused);
        area = undefined;
      };
    },
    attach(id, element) {
      placed.set(element, id);
      element.addEventListener("wheel", scroll, { passive: false });
      placeOnce();
      return () => {
        element.removeEventListener("wheel", scroll);
        placed.delete(element);
        placeOnce();
      };
    },
    follow(next) {
      const before = isPicking;
      isPicking = next;
      if (before === undefined || before === next) return;
      if (next) {
        opener = document.activeElement;
        focusFirst();
        return;
      }
      if (document.activeElement === document.body && opener instanceof HTMLElement)
        opener.focus({ preventScroll: true });
      opener = null;
      stop = undefined;
      stopAt = 0;
    },
    enter(pick) {
      stop = pick;
      stopAt = picks().indexOf(pick);
      if (pick.hasAttribute("data-hidden")) reveal(pick);
      else for (const other of picks()) other.tabIndex = other === pick ? 0 : -1;
    },
    move(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const all = picks();
      const at = all.findIndex((pick) => pick === document.activeElement);
      const isMirrored = isRightToLeft(area!.root);
      const next = nextIndex(event.key, at, all.length - 1, isMirrored);
      const pick = next === undefined ? undefined : all[next];
      if (!pick) return;
      event.preventDefault();
      reveal(pick);
      pick.focus({ preventScroll: true });
    },
  };
}
