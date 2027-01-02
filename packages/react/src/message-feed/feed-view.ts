import { followScroll, scrollToEnd, type LoadStatus } from "@culmen/core";
import { flushSync } from "react-dom";

export interface Anchor {
  key: string;
  offset: number;
}

export interface FeedView {
  top: number;
  size: number;
  gap: number;
  anchor: Anchor | undefined;
}

export interface ShownFeed {
  view: FeedView;
  keys: readonly string[];
  status: LoadStatus;
  focusable: boolean;
  onStartReached: (() => void) | undefined;
  onJump: ((key: string) => void) | undefined;
}

export interface FeedEvents {
  onView: (view: FeedView) => void;
  onMeasure: (sizes: ReadonlyMap<string, number>) => void;
  onAway: (away: boolean, lastKey: string | undefined) => void;
  onTarget: (key: string | undefined) => void;
  onFocused: (key: string | undefined) => void;
}

export const itemClass = "culmen-message-feed__item";

export const keyOf = (element: Element | null) =>
  element?.closest<HTMLElement>(`.${itemClass}`)?.dataset["key"];

export const firstView: FeedView = { top: 0, size: 0, gap: 0, anchor: undefined };

const targetDuration = 2000;

const framesToSettle = 4;

export function createFeedView({ onView, onMeasure, onAway, onTarget, onFocused }: FeedEvents) {
  const known = new Map<string, number>();
  const pending = new Map<string, number>();
  let shown: ShownFeed;
  let viewport!: HTMLElement;
  let content!: HTMLElement;
  let away = false;
  let scrolling = false;
  let shift = 0;
  let topBefore = 0;
  let jump: Anchor | undefined;
  let left: Anchor | undefined;
  let held: object | undefined;
  let jumped: string | undefined;
  let jumpFrame = 0;
  let measureFrame = 0;
  let targetTimer: ReturnType<typeof setTimeout> | undefined;
  let reached: string | undefined;
  let resizes: ResizeObserver | undefined;

  const scrolledTo = () => viewport.scrollTop + shift;
  const elementOf = (key: string) =>
    [...content.children].find(
      (item): item is HTMLElement => (item as HTMLElement).dataset["key"] === key,
    );
  const offsetInView = (element: Element) =>
    element.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  const firstInView = (): Anchor | undefined => {
    const edge = viewport.getBoundingClientRect();
    const element = [...content.children].find((item): item is HTMLElement => {
      const { top, bottom } = item.getBoundingClientRect();
      return bottom > edge.top && top < edge.bottom;
    });
    return element && { key: element.dataset["key"]!, offset: offsetInView(element) };
  };

  const reachStart = () => {
    const first = shown.keys[0];
    if (first === undefined || first === reached || !shown.onStartReached) return;
    if (shown.status !== "done") return;
    reached = first;
    shown.onStartReached();
  };
  const read = () => {
    const size = viewport.clientHeight;
    onView({
      top: scrolledTo(),
      size,
      gap: parseFloat(getComputedStyle(content).rowGap) || 0,
      anchor: jump ?? firstInView(),
    });
    if (scrolledTo() < size) reachStart();
  };

  const shiftContent = (next: number) => {
    shift = next;
    content.style.translate = next === 0 ? "" : `0 ${-next}px`;
  };
  const applyShift = () => {
    if (shift === 0) return;
    const top = scrolledTo();
    shiftContent(0);
    viewport.scrollTop = top;
  };
  const moveBy = (distance: number) => {
    shiftContent(shift + distance);
    if (!scrolling || scrolledTo() < 0) applyShift();
  };

  const holdPlace = (now: number) => {
    const { top, anchor } = shown.view;
    if (!jump && !away) {
      if (now < top) return;
      shiftContent(0);
      scrollToEnd(viewport);
      return;
    }
    if (!anchor) {
      if (firstInView()) read();
      return;
    }
    const element = elementOf(anchor.key);
    if (!element) return;
    const moved = offsetInView(element) - (anchor.offset - (now - top));
    if (Math.abs(moved) < 1) return;
    moveBy(moved);
    if (jump) jump = { key: jump.key, offset: offsetInView(element) };
    read();
  };

  const setAway = (next: boolean) => {
    away = next;
    onAway(next, shown.keys.at(-1));
  };

  const endJump = () => {
    if (!jump) return;
    jump = undefined;
    cancelAnimationFrame(jumpFrame);
    flushSync(read);
  };
  const goTo = (key: string, offset = viewport.clientHeight / 4) => {
    cancelAnimationFrame(jumpFrame);
    scrolling = false;
    applyShift();
    jump = { key, offset };
    read();
    let frames = framesToSettle;
    const wait = () => {
      frames -= 1;
      if (frames === 0) endJump();
      else jumpFrame = requestAnimationFrame(wait);
    };
    jumpFrame = requestAnimationFrame(wait);
  };
  const finishJump = () => {
    flushSync(() => {});
    flushSync(() => holdPlace(viewport.scrollTop));
  };

  const commitSizes = () => {
    measureFrame = 0;
    for (const [key, size] of pending) known.set(key, size);
    pending.clear();
    flushSync(() => onMeasure(known));
  };

  return {
    show: (next: ShownFeed) => {
      if (shown?.status !== next.status && next.status !== "running") reached = undefined;
      shown = next;
    },
    retry: () => {
      reached = shown.keys[0];
      shown.onStartReached?.();
    },
    leaveRetry: (button: HTMLButtonElement) => () => {
      if (button.ownerDocument.activeElement !== button) return;
      const stop = content.querySelector<HTMLElement>(`:scope > .${itemClass}[tabindex="0"]`);
      (stop ?? viewport).focus({ preventScroll: true });
    },
    rememberTop: () => {
      topBefore = scrolledTo();
    },
    holdAfterChange: (range: object) => {
      if (range === held) return;
      held = range;
      holdPlace(topBefore);
    },
    observe: (element: HTMLElement) => {
      resizes ??= new ResizeObserver((entries) => {
        for (const entry of entries)
          pending.set(
            (entry.target as HTMLElement).dataset["key"]!,
            entry.borderBoxSize[0]!.blockSize,
          );
        flushSync(() => holdPlace(scrolledTo()));
        measureFrame ||= requestAnimationFrame(commitSizes);
      });
      const observer = resizes;
      observer.observe(element);
      return () => observer.unobserve(element);
    },
    attach: (nextViewport: HTMLElement, nextContent: HTMLElement) => {
      viewport = nextViewport;
      content = nextContent;
      const stopFollowing = followScroll(
        viewport,
        content,
        (following) => flushSync(() => setAway(!following)),
        { isReleased: () => jump !== undefined },
      );
      const box = new ResizeObserver(() =>
        flushSync(() => {
          holdPlace(scrolledTo());
          read();
        }),
      );
      box.observe(viewport);
      if (left) goTo(left.key, left.offset);
      else read();
      left = undefined;
      const listeners = new AbortController();
      const { signal } = listeners;
      viewport.addEventListener(
        "scroll",
        () => {
          scrolling = !jump && "onscrollend" in viewport;
          flushSync(() => {
            read();
            onFocused(
              viewport.contains(document.activeElement) ? keyOf(document.activeElement) : undefined,
            );
          });
        },
        { passive: true, signal },
      );
      viewport.addEventListener(
        "scrollend",
        () => {
          scrolling = false;
          applyShift();
          flushSync(read);
        },
        { signal },
      );
      viewport.addEventListener("wheel", endJump, { passive: true, signal });
      viewport.addEventListener("pointerdown", endJump, { signal });
      return () => {
        listeners.abort();
        stopFollowing();
        box.disconnect();
        cancelAnimationFrame(jumpFrame);
        cancelAnimationFrame(measureFrame);
        clearTimeout(targetTimer);
        measureFrame = 0;
        left = jump ?? (away ? shown.view.anchor : undefined);
        jump = undefined;
        scrolling = false;
        shiftContent(0);
        setAway(false);
        onTarget(undefined);
      };
    },
    jumpTo: (key: string | undefined) => {
      if (key === undefined || key === jumped) {
        jumped = key;
        return;
      }
      const inside = viewport.contains(document.activeElement);
      goTo(key);
      onTarget(key);
      clearTimeout(targetTimer);
      targetTimer = setTimeout(() => onTarget(undefined), targetDuration);
      let isCanceled = false;
      queueMicrotask(() => {
        if (isCanceled) return;
        jumped = key;
        finishJump();
        shown.onJump?.(key);
        if (inside && shown.focusable) elementOf(key)?.focus({ preventScroll: true });
      });
      return () => {
        isCanceled = true;
      };
    },
    focusItem: (key: string) => {
      if (!elementOf(key)) {
        goTo(key);
        finishJump();
      }
      const element = elementOf(key);
      if (!element) return;
      element.focus({ preventScroll: true });
      const { top, bottom } = element.getBoundingClientRect();
      const edge = viewport.getBoundingClientRect();
      if (top < edge.top || bottom - top > edge.height) viewport.scrollTop += top - edge.top;
      else if (bottom > edge.bottom) viewport.scrollTop += bottom - edge.bottom;
    },
  };
}
