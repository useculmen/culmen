import { keepEqual } from "./keep-equal.ts";
import {
  passageBlocks,
  passageFinder,
  passageOf,
  passageRanges,
  scrollToPassage,
  selectPassage,
  type Passage,
  type PassageBox,
} from "./passages.ts";

export interface Annotation extends Partial<Passage> {
  id: string;
  author: string;
  body: string;
  time?: string;
  agent?: boolean;
  resolved?: boolean;
  outdated?: boolean;
  saving?: boolean;
}

export type NewAnnotation = Partial<Passage> & { body: string };

export interface AnnotationDraft<About extends object = Partial<Passage>> {
  key: number;
  about: About;
  body: string;
  sent?: { body: string; seen: ReadonlySet<string>; shown?: string };
  hasFailed?: boolean;
}

export const passageIn = ({ start, end, quote }: Partial<Passage>): Passage | null =>
  start === undefined || end === undefined
    ? null
    : { start, end, ...(quote === undefined ? {} : { quote }) };

export const isDraftOpen = ({ sent }: Pick<AnnotationDraft, "sent">) => sent?.shown === undefined;

export const isDraftWaiting = ({ body, sent }: Pick<AnnotationDraft, "body" | "sent">) =>
  sent !== undefined && body.trim() === sent.body;

export const settleDrafts = <About extends object>(
  drafts: readonly AnnotationDraft<About>[],
  items: readonly Annotation[],
  isSameTarget: (item: Annotation, about: About) => boolean,
): { drafts: readonly AnnotationDraft<About>[]; landed: ReadonlyMap<number, string> } => {
  const landed = new Map<number, string>();
  const claimed = new Set<string>();
  const next = drafts.flatMap((draft): AnnotationDraft<About>[] => {
    const { sent, ...unsent } = draft;
    if (!sent) return [draft];
    const item = items.find(
      ({ id, body, ...rest }) =>
        !sent.seen.has(id) &&
        !claimed.has(id) &&
        body.trim() === sent.body &&
        isSameTarget({ id, body, ...rest }, draft.about),
    );
    if (!item) return sent.shown === undefined ? [draft] : [{ ...unsent, hasFailed: true }];
    claimed.add(item.id);
    if (draft.body.trim() !== sent.body) return [unsent];
    landed.set(draft.key, item.id);
    if (!item.saving) return [];
    return sent.shown === item.id ? [draft] : [{ ...draft, sent: { ...sent, shown: item.id } }];
  });
  return {
    drafts:
      next.length === drafts.length && next.every((draft, index) => draft === drafts[index])
        ? drafts
        : next,
    landed,
  };
};

export interface AnnotationDraftPlace<About extends object = Partial<Passage>> {
  key: number;
  about: About;
  isOpen: boolean;
}

export interface AnnotationDrafts<About extends object = Partial<Passage>> {
  subscribe: (listener: () => void) => () => void;
  all: () => readonly AnnotationDraft<About>[];
  places: () => readonly AnnotationDraftPlace<About>[];
  get: (key: number) => AnnotationDraft<About> | undefined;
  landedAs: (key: number) => string | undefined;
  settle: (items: readonly Annotation[]) => void;
  attach: (key: number, form: HTMLFormElement) => () => void;
  focus: (key: number) => void;
  open: (about: About, opener: HTMLElement | null) => void;
  write: (key: number, body: string) => void;
  send: (key: number, add: (comment: About & { body: string }) => boolean) => void;
  discard: (key: number) => void;
}

export interface AnnotationDraftsOptions<About extends object> {
  items: readonly Annotation[];
  isSameTarget: (target: Annotation | About, about: About) => boolean;
  draw: (change: () => void) => void;
}

export function createAnnotationDrafts<About extends object = Partial<Passage>>({
  items,
  isSameTarget,
  draw,
}: AnnotationDraftsOptions<About>): AnnotationDrafts<About> {
  const landed = new Map<number, string>();
  const forms = new Map<number, HTMLFormElement>();
  const openers = new Map<number, HTMLElement | null>();
  const listeners = new Set<() => void>();
  let known = items;
  let last = 0;
  let drafts: readonly AnnotationDraft<About>[] = [];
  let places: readonly AnnotationDraftPlace<About>[] = [];

  const set = (next: readonly AnnotationDraft<About>[]) => {
    if (next === drafts) return;
    drafts = next;
    places = keepEqual(
      places,
      next.map((draft) => ({ key: draft.key, about: draft.about, isOpen: isDraftOpen(draft) })),
    );
    for (const listener of listeners) listener();
  };

  const changed = (key: number, next: Partial<AnnotationDraft<About>>) =>
    drafts.map((draft) => (draft.key === key ? { ...draft, ...next } : draft));

  const settled = (all: readonly AnnotationDraft<About>[]) => {
    const result = settleDrafts(all, known, isSameTarget);
    for (const [key, id] of result.landed) landed.set(key, id);
    return result.drafts;
  };

  const get = (key: number) => drafts.find((draft) => draft.key === key);

  const focus = (key: number) => forms.get(key)?.querySelector("textarea")?.focus();

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    all: () => drafts,
    places: () => places,
    get,
    landedAs: (key) => landed.get(key),
    settle(next) {
      known = next;
      set(settled(drafts));
    },
    attach(key, form) {
      forms.set(key, form);
      return () => {
        if (forms.get(key) === form) forms.delete(key);
      };
    },
    focus,
    open(about, opener) {
      const same = drafts.find((draft) => !draft.sent && isSameTarget(draft.about, about));
      const blank = drafts.find((draft) => !draft.sent && draft.body.trim() === "");
      const key = (same ?? blank)?.key ?? (last += 1);
      openers.set(key, opener);
      draw(() => {
        if (same) return;
        set(blank ? changed(key, { about }) : [...drafts, { key, about, body: "" }]);
      });
      focus(key);
    },
    write: (key, body) => set(changed(key, { body, hasFailed: false })),
    send(key, add) {
      const draft = get(key);
      if (!draft) return;
      const body = draft.body.trim();
      if (body === "") return focus(key);
      if (isDraftWaiting(draft)) return;
      const seen = new Set(known.map(({ id }) => id));
      if (!add({ ...draft.about, body })) return;
      set(settled(changed(key, { sent: { body, seen }, hasFailed: false })));
    },
    discard(key) {
      draw(() => set(drafts.filter((draft) => draft.key !== key)));
      const opener = openers.get(key);
      openers.delete(key);
      if (opener?.isConnected) opener.focus();
    },
  };
}

export interface AnnotationFocus {
  attach: (id: string, element: HTMLElement) => () => void;
  enterItem: (id: string) => void;
  enterDraft: (key: number) => void;
  leave: (root: HTMLElement, target: Element) => void;
  forget: () => void;
  follow: (root: HTMLElement, order: readonly string[]) => void;
}

export function createAnnotationFocus(
  drafts: Pick<AnnotationDrafts, "landedAs" | "focus"> & {
    all: () => readonly Pick<AnnotationDraft, "key" | "hasFailed">[];
  },
): AnnotationFocus {
  const items = new Map<string, HTMLElement>();
  let focused: { item: string } | { draft: number } | undefined;
  let order: readonly string[] = [];

  const focusItem = (id: string) => {
    const element = items.get(id);
    if (!element?.isConnected) return false;
    const fold = element.closest("details:not([open])");
    (fold ? fold.querySelector("summary") : element)?.focus();
    return true;
  };

  return {
    attach(id, element) {
      items.set(id, element);
      return () => {
        if (items.get(id) === element) items.delete(id);
      };
    },
    enterItem(id) {
      focused = { item: id };
    },
    enterDraft(key) {
      focused = { draft: key };
    },
    leave(root, target) {
      queueMicrotask(() => {
        if (target.isConnected && !root.contains(document.activeElement)) focused = undefined;
      });
    },
    forget() {
      focused = undefined;
    },
    follow(root, now) {
      const before = order;
      order = now;
      queueMicrotask(() => {
        if (!focused || document.activeElement !== document.body) return;
        if ("draft" in focused) {
          const id = drafts.landedAs(focused.draft);
          if (id !== undefined && focusItem(id)) focused = { item: id };
          return;
        }
        const { item } = focused;
        const failed = drafts
          .all()
          .find(({ key, hasFailed }) => hasFailed && drafts.landedAs(key) === item);
        if (failed) return drafts.focus(failed.key);
        if (focusItem(item)) return;
        if (!before.slice(before.indexOf(item)).some(focusItem)) root.focus();
      });
    },
  };
}

export const placeAnnotations = <Item extends Annotation>(
  items: readonly Item[],
  text: string | undefined,
): { items: readonly Item[]; found: ReadonlyMap<string, Passage | null> } => {
  if (text === undefined) return { items, found: new Map() };
  const find = passageFinder(text);
  const found = new Map(
    items.flatMap((item) => {
      const passage = passageIn(item);
      return passage ? [[item.id, find(passage)] as const] : [];
    }),
  );
  return {
    items: items.map((item) =>
      found.get(item.id) === null && !item.outdated ? { ...item, outdated: true } : item,
    ),
    found,
  };
};

export interface MarkedPassage {
  id: string | undefined;
  passage: Passage;
}

export const markedPassages = (
  text: string | undefined,
  items: readonly Annotation[],
  found: ReadonlyMap<string, Passage | null>,
  current: string | null,
  drafts: readonly { about: Partial<Passage> }[],
): readonly MarkedPassage[] => {
  if (text === undefined) return [];
  const find = passageFinder(text);
  return [
    ...items
      .filter((item) => !item.resolved || item.id === current)
      .map(({ id }) => ({ id, passage: found.get(id) })),
    ...drafts.map(({ about }) => {
      const passage = passageIn(about);
      return { id: undefined, passage: passage && find(passage) };
    }),
  ].flatMap(({ id, passage }) => (passage ? [{ id, passage }] : []));
};

const isIn = ({ x, y, width, height }: PassageBox, point: { x: number; y: number }) =>
  point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;

export const passageAt = <P extends { boxes: readonly PassageBox[] }>(
  passages: readonly P[],
  point: { x: number; y: number },
): P | undefined => passages.findLast(({ boxes }) => boxes.some((box) => isIn(box, point)));

export interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export const placeByPassage = ({
  first,
  last,
  view,
  width,
  height,
  gap,
}: {
  first: Edges;
  last: Edges;
  view: Edges;
  width: number;
  height: number;
  gap: number;
}): { x: number; y: number } | null => {
  const x = clamp((last.left + last.right - width) / 2, view.left, view.right - width);
  const below = last.bottom + gap;
  if (below >= view.top && below + height <= view.bottom) return { x, y: below };
  const above = first.top - gap - height;
  if (above >= view.top && above + height <= view.bottom) return { x, y: above };
  const between = Math.min(last.top - gap, view.bottom) - height;
  return between >= Math.max(first.bottom + gap, view.top) ? { x, y: between } : null;
};

const handleGap = 48;
const mouseGap = 8;
const interactive = "a, button, input, select, textarea, summary, label, [contenteditable]";

const viewEdges = (): Edges => {
  const view = window.visualViewport;
  const left = view?.offsetLeft ?? 0;
  const top = view?.offsetTop ?? 0;
  return {
    left,
    top,
    right: left + (view?.width ?? innerWidth),
    bottom: top + (view?.height ?? innerHeight),
  };
};

const viewIn = (log: Element, page: Edges, isTouched: boolean): Edges => {
  const { left, top, right, bottom } = log.getBoundingClientRect();
  return {
    left: Math.max(left, page.left),
    top: Math.max(top, page.top),
    right: Math.min(right, page.right),
    bottom: isTouched ? page.bottom : Math.min(bottom, page.bottom),
  };
};

export const placePassageControl = (
  control: HTMLElement,
  content: HTMLElement,
  origin: HTMLElement,
  passage: Passage,
  { log }: { log?: Element } = {},
): void => {
  const isTouched = matchMedia("(any-pointer: coarse)").matches;
  const area = log?.getBoundingClientRect();
  const rects = passageRanges(content, passage)
    .flatMap((range) => [...range.getClientRects()])
    .filter(({ top, bottom }) => !area || (bottom > area.top && top < area.bottom));
  const { width, height } = control.getBoundingClientRect();
  const placeIn = (view: Edges) =>
    placeByPassage({
      first: rects[0]!,
      last: rects.at(-1)!,
      view,
      width,
      height,
      gap: isTouched ? handleGap : mouseGap,
    });
  const page = viewEdges();
  const place =
    rects.length > 0 && ((log && placeIn(viewIn(log, page, isTouched))) ?? placeIn(page));
  const from = origin.getBoundingClientRect();
  control.style.visibility = place ? "visible" : "hidden";
  if (!place) return;
  control.style.left = `${place.x - from.left}px`;
  control.style.top = `${place.y - from.top}px`;
};

export const selectedPassage = (content: Element): Passage | null => {
  const selection = getSelection();
  return selection && selection.rangeCount > 0 && !selection.isCollapsed
    ? passageOf(content, selection.getRangeAt(0))
    : null;
};

export const pressedPassage = <P extends { boxes: readonly PassageBox[] }>(
  event: MouseEvent,
  origin: Element,
  passages: readonly P[],
): P | undefined => {
  if (event.defaultPrevented || getSelection()?.isCollapsed === false) return undefined;
  if (event.target instanceof Element && event.target.closest(interactive)) return undefined;
  const { left, top } = origin.getBoundingClientRect();
  return passageAt(passages, { x: event.clientX - left, y: event.clientY - top });
};

export const selectPassageByKey = (
  content: HTMLElement,
  event: KeyboardEvent,
  comment: (passage: Passage) => void,
): void => {
  if (event.target !== content) return;
  const passage = selectedPassage(content);
  if (passage && event.key === "Escape") {
    event.preventDefault();
    getSelection()?.removeAllRanges();
    return;
  }
  if (passage && event.key === "Enter") {
    event.preventDefault();
    comment(passage);
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  const starts = !passage && event.shiftKey && event.key.startsWith("Arrow");
  if (!starts && !(passage && step !== 0 && !event.shiftKey)) return;
  event.preventDefault();
  const blocks = passageBlocks(content);
  const at = passage
    ? blocks.findLastIndex(({ start }) => start <= passage.start) + step
    : blocks.findIndex((block) =>
        passageRanges(content, block).some((range) => range.getBoundingClientRect().bottom > 0),
      );
  const next = blocks[at];
  if (!next) return;
  selectPassage(content, next);
  scrollToPassage(content, next);
};

export interface PassageWatch {
  measureSoon: () => void;
  release: () => void;
  stop: () => void;
}

export function watchPassages(
  content: HTMLElement,
  {
    isControl,
    onText,
    onMeasure,
    onSelection,
  }: {
    isControl: (target: Node) => boolean;
    onText: () => void;
    onMeasure: () => void;
    onSelection: () => void;
  },
): PassageWatch {
  let isHeld = false;
  let isPressing = false;
  let frame = 0;
  const measureSoon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(onMeasure);
  };
  const select = () => {
    if (!isHeld && !isPressing) onSelection();
  };
  const changes = new MutationObserver((records) => {
    if (records.some(({ type }) => type !== "attributes")) onText();
    if (records.some(({ type }) => type === "attributes")) select();
    measureSoon();
  });
  changes.observe(content, {
    characterData: true,
    childList: true,
    subtree: true,
    attributeFilter: ["data-streaming"],
  });
  const sizes = new ResizeObserver(measureSoon);
  sizes.observe(content);
  const listening = new AbortController();
  const { signal } = listening;
  document.addEventListener("selectionchange", select, { signal });
  document.addEventListener("scroll", measureSoon, { signal, capture: true, passive: true });
  window.addEventListener("resize", measureSoon, { signal });
  document.fonts.addEventListener("loadingdone", measureSoon, { signal });
  document.addEventListener(
    "pointerdown",
    (event) => {
      isHeld = isControl(event.target as Node);
      isPressing = !isHeld && event.pointerType === "mouse";
    },
    { signal, capture: true },
  );
  for (const type of ["pointerup", "pointercancel"] as const)
    document.addEventListener(
      type,
      ({ clientX, clientY }) => {
        const under = document.elementFromPoint(clientX, clientY);
        if (isHeld && type === "pointerup" && under && isControl(under)) return;
        if (!isHeld && !isPressing) return;
        isHeld = false;
        isPressing = false;
        select();
      },
      { signal },
    );
  return {
    measureSoon,
    release() {
      isHeld = false;
    },
    stop() {
      listening.abort();
      changes.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
