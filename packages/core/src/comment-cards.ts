import { announce, readableText } from "./announce.ts";
import type { Edges } from "./annotations.ts";
import type { CommentThread, NewCommentThread } from "./comments.ts";

export interface CommentPlaces {
  boxOf: (threadId: string, target?: string) => Edges | null;
  watch: (moved: () => void) => () => void;
  reveal?: (threadId: string, target?: string) => void;
  startOf?: () => number;
}

export const stackBeside = (
  cards: readonly { place: number; height: number }[],
  current: number,
  gap: number,
  start = 0,
): number[] => {
  const fixed = Math.max(0, current);
  const wanted = cards.map(({ place }) => Math.max(place, start));
  for (let index = fixed - 1; index >= 0; index -= 1)
    wanted[index] = Math.min(wanted[index]!, wanted[index + 1]! - gap - cards[index]!.height);
  let free = start;
  return cards.map(({ height }, index) => {
    const top = Math.max(wanted[index]!, free);
    free = top + height + gap;
    return top;
  });
};

const gap = 12;

const interactive = "a, button, input, select, textarea, summary, label, [contenteditable]";

export const isPressOnCard = ({ target }: Event): boolean =>
  !(target instanceof Element && target.closest(interactive)) &&
  getSelection()?.isCollapsed !== false;

export const focusCommentField = (root: Element | null | undefined): void =>
  root?.querySelector<HTMLElement>(".culmen-prompt-editor__field")?.focus({ preventScroll: true });

const holds = (node: Node | null | undefined, offset: number) =>
  node?.isConnected && offset <= (node instanceof Text ? node.length : node.childNodes.length);

export const readCaret = (): (() => void) => {
  const { anchorNode, anchorOffset = 0, focusNode, focusOffset = 0 } = getSelection() ?? {};
  return () => {
    if (holds(anchorNode, anchorOffset) && holds(focusNode, focusOffset))
      getSelection()!.setBaseAndExtent(anchorNode!, anchorOffset, focusNode!, focusOffset);
  };
};

const isSameOrder = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((id, index) => id === other[index]);

const startOf = (places: CommentPlaces, root: HTMLElement) =>
  places.startOf?.() ?? root.getBoundingClientRect().top;

export interface CommentCardsView {
  given: readonly string[];
  ids: readonly string[];
  shown: string | null;
  places: CommentPlaces | undefined;
  restoreCaret?: (() => void) | undefined;
}

export interface CommentCards {
  start: (root: HTMLElement, list: HTMLElement) => () => void;
  attach: (id: string, element: HTMLElement) => () => void;
  find: (id: string) => HTMLElement | undefined;
  watch: (places: CommentPlaces | undefined) => () => void;
  inOrder: (ids: readonly string[], places: CommentPlaces | undefined) => readonly string[];
  follow: (view: CommentCardsView) => void;
  reveal: (id: string) => void;
  enter: (id: string, target: Element) => void;
  leave: (target: Element) => void;
  announceNew: (
    thread: CommentThread | undefined,
    say: (author: string, text: string) => string,
  ) => void;
}

export function createCommentCards(
  onMove: (order: readonly string[]) => void,
  threads: () => readonly (NewCommentThread | null | undefined)[] = () => [],
): CommentCards {
  const elements = new Map<string, HTMLElement>();
  const lastPlaces = new Map<string, number>();
  let panel: { root: HTMLElement; list: HTMLElement; sizes: ResizeObserver } | undefined;
  let view: CommentCardsView = { given: [], ids: [], shown: null, places: undefined };
  let hasView = false;
  let focused: { id: string; element: Element } | undefined;
  let heard: { id: string; comments: ReadonlySet<string> } | undefined;
  let opened: string | undefined;
  let isBeside = false;
  let isMoved = false;
  let isChecking = false;
  let frame = 0;

  const targetOf = (threadId: string) =>
    threads().find((thread) => thread?.id === threadId)?.target;

  const inOrder = (ids: readonly string[], places: CommentPlaces | undefined) => {
    if (!places || !panel) return ids;
    const start = startOf(places, panel.root);
    return ids
      .map((id) => {
        const box = places.boxOf(id, targetOf(id));
        return { id, top: box ? box.top - start : (lastPlaces.get(id) ?? Infinity) };
      })
      .toSorted((a, b) => (a.top === b.top ? 0 : a.top - b.top))
      .map(({ id }) => id);
  };

  const place = (isAnimated: boolean) => {
    if (!panel) return;
    const { root, list } = panel;
    const { ids, places, shown } = view;
    const boxes = ids.map((id) => places?.boxOf(id, targetOf(id)) ?? null);
    const edges = root.getBoundingClientRect();
    const known = boxes.filter((box) => box !== null);
    if (!places) isBeside = false;
    else if (known.length > 0)
      isBeside = known.some(
        ({ left, right }) => right <= edges.left + 1 || left >= edges.right - 1,
      );
    list.toggleAttribute("data-beside", isBeside);
    list.toggleAttribute("data-animated", isAnimated && isBeside);
    if (!places || !isBeside) {
      list.style.removeProperty("block-size");
      for (const element of elements.values()) element.style.removeProperty("inset-block-start");
      return;
    }
    const top = list.getBoundingClientRect().top;
    const from = startOf(places, root);
    const start = Math.min(0, from - edges.top);
    list.toggleAttribute("data-clipped", start < 0);
    let before = start;
    const stack = ids.map((id, index) => {
      const box = boxes[index];
      if (box) lastPlaces.set(id, box.top - from);
      before = lastPlaces.has(id) ? lastPlaces.get(id)! + from - top : before;
      return { place: before, height: elements.get(id)?.offsetHeight ?? 0 };
    });
    const tops = stackBeside(stack, ids.indexOf(shown ?? ""), gap, start);
    ids.forEach((id, index) => {
      const element = elements.get(id);
      if (element) element.style.insetBlockStart = `${tops[index]}px`;
    });
    const end = Math.max(0, ...stack.map(({ height }, index) => tops[index]! + height));
    list.style.blockSize = `${end}px`;
  };

  const placeSoon = (moved: boolean) => {
    isMoved ||= moved;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const hasMoved = isMoved;
      isMoved = false;
      place(!hasMoved);
      const order = inOrder(view.given, view.places);
      if (hasMoved && !isSameOrder(order, view.ids)) onMove(order);
      if (opened !== undefined && !isBeside)
        elements.get(opened)?.scrollIntoView({ block: "nearest" });
      opened = undefined;
    });
  };

  const keepFocus = (before: readonly string[], restoreCaret: (() => void) | undefined) => {
    if (!focused || !panel) return;
    const { ids } = view;
    const { id, element } = focused;
    const isLost = document.activeElement === document.body;
    if (element.isConnected) {
      if (isLost) (element as HTMLElement).focus({ preventScroll: true });
      if (!isSameOrder(ids, before) && document.activeElement === element) restoreCaret?.();
      return;
    }
    if (!isLost) return;
    const next = [id, ...before.slice(before.indexOf(id) + 1), ...ids.toReversed()].find((other) =>
      ids.includes(other),
    );
    const target =
      next === undefined ? null : elements.get(next)?.querySelector<HTMLElement>("button");
    (target ?? panel.list).focus({ preventScroll: true });
  };

  return {
    start(root, list) {
      const sizes = new ResizeObserver(() => placeSoon(false));
      panel = { root, list, sizes };
      sizes.observe(root);
      for (const element of elements.values()) sizes.observe(element);
      return () => {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        panel = undefined;
      };
    },
    attach(id, element) {
      elements.set(id, element);
      panel?.sizes.observe(element);
      return () => {
        panel?.sizes.unobserve(element);
        if (elements.get(id) === element) elements.delete(id);
      };
    },
    find: (id) => elements.get(id),
    watch: (places) => places?.watch(() => placeSoon(true)) ?? (() => {}),
    inOrder,
    follow(next) {
      const { ids: before, shown } = view;
      if (hasView && next.shown !== null && next.shown !== shown) opened = next.shown;
      hasView = true;
      view = next;
      placeSoon(false);
      if (isChecking) return;
      isChecking = true;
      queueMicrotask(() => {
        isChecking = false;
        keepFocus(before, next.restoreCaret);
      });
    },
    reveal: (id) => {
      if (isBeside) view.places?.reveal?.(id, targetOf(id));
    },
    enter(id, target) {
      focused = { id, element: target };
      const card = elements.get(id);
      if (!isBeside || !card || !panel) return;
      if (card.getBoundingClientRect().top < panel.root.getBoundingClientRect().top)
        view.places?.reveal?.(id, targetOf(id));
    },
    leave: (target) =>
      queueMicrotask(() => {
        if (target.isConnected && !panel?.list.contains(document.activeElement))
          focused = undefined;
      }),
    announceNew(thread, say) {
      const before = heard;
      heard = thread && { id: thread.id, comments: new Set(thread.comments.map(({ id }) => id)) };
      if (!thread || thread.id !== before?.id) return;
      for (const { id, author, mine } of thread.comments) {
        if (mine || before.comments.has(id)) continue;
        const body = elements
          .get(thread.id)
          ?.querySelector(`[data-comment="${CSS.escape(id)}"] .culmen-comments__body`);
        if (body)
          announce(say(author, readableText(body)), {
            priority: "next",
            topic: `comment:${id}`,
            from: body,
          });
      }
    },
  };
}

const isElsewhere = (target: EventTarget | null) =>
  target instanceof Node &&
  !(target instanceof Element ? target : target.parentElement)?.closest(".culmen-comments");

const isMoving = (animation: Animation) =>
  animation.playState === "running" &&
  animation.effect?.getComputedTiming().endTime !== Infinity &&
  isElsewhere((animation.effect as KeyframeEffect).target);

export const createElementPlaces = (
  root: () => Element | null | undefined,
  find: (threadId: string, target?: string) => Element | null | undefined,
): CommentPlaces => ({
  boxOf: (threadId, target) => {
    const element = find(threadId, target);
    return element?.checkVisibility() ? element.getBoundingClientRect() : null;
  },
  reveal: (threadId, target) =>
    find(threadId, target)?.scrollIntoView({ block: "nearest", inline: "nearest" }),
  watch: (moved) => {
    const element = root();
    if (!element) return () => {};
    const sizes = new ResizeObserver(moved);
    sizes.observe(element);
    const changes = new MutationObserver((records) => {
      if (records.some(({ target }) => isElsewhere(target))) moved();
    });
    changes.observe(element, {
      attributeFilter: ["class", "style", "hidden", "data-comment-target", "data-comment-label"],
      characterData: true,
      childList: true,
      subtree: true,
    });
    let frame = 0;
    const follow = () => {
      moved();
      cancelAnimationFrame(frame);
      if (element.getAnimations({ subtree: true }).some(isMoving))
        frame = requestAnimationFrame(follow);
    };
    const change = ({ target }: Event) => {
      if (isElsewhere(target)) follow();
    };
    const listening = new AbortController();
    const { signal } = listening;
    for (const type of ["transitionrun", "transitionend", "animationstart", "toggle", "load"])
      element.addEventListener(type, change, { capture: true, signal });
    element.ownerDocument.addEventListener("scroll", moved, {
      capture: true,
      passive: true,
      signal,
    });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
      listening.abort();
    };
  },
});
