export interface TocItem {
  id: string;
  label: string;
  level?: 1 | 2 | 3;
}

const citations = ".culmen-citation, [data-citation]";

const labelOf = (heading: Element) => {
  const copy = heading.cloneNode(true) as Element;
  for (const citation of copy.querySelectorAll(citations)) citation.remove();
  return copy.textContent.replace(/\s+/g, " ").trim();
};

export const headingItems = (root: Element, levels: readonly number[] = [2, 3]): TocItem[] => {
  const ranks = [...new Set(levels)].toSorted((a, b) => a - b);
  return Array.from(root.querySelectorAll("h1, h2, h3, h4, h5, h6"), (heading) => ({
    id: heading.id,
    label: labelOf(heading),
    rank: ranks.indexOf(Number(heading.localName.slice(1))),
  }))
    .filter(({ id, label, rank }) => id && label && rank >= 0)
    .map(({ id, label, rank }) => ({ id, label, level: Math.min(rank + 1, 3) as 1 | 2 | 3 }));
};

const slack = 32;
const restAfter = 150;
const byHand = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

const sizeOf = (length: string) => Number.parseFloat(length) || 0;

const scrolls = (element: Element) =>
  element.scrollHeight > element.clientHeight &&
  /auto|scroll/.test(getComputedStyle(element).overflowY) &&
  (element !== document.body || getComputedStyle(document.documentElement).overflowY !== "visible");

const scrollerOf = (heading: Element) => {
  let parent = heading.parentElement;
  while (parent && parent !== document.documentElement && !scrolls(parent))
    parent = parent.parentElement;
  return parent ?? document.documentElement;
};

const viewOf = (scroller: Element) => {
  const isPage = scroller === document.documentElement;
  const height = isPage ? Math.max(scroller.clientHeight, innerHeight) : scroller.clientHeight;
  const start = isPage ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop;
  const room = scroller.scrollHeight - height;
  return {
    line: start + sizeOf(getComputedStyle(scroller).scrollPaddingTop),
    end: start + height,
    isAtEnd: room > 1 && scroller.scrollTop >= room - 2,
  };
};

const targetOf = ({ hash }: { hash: string }) => {
  const raw = hash.slice(1);
  try {
    return [raw, decodeURIComponent(raw)];
  } catch {
    return [raw];
  }
};

const linkIn = ({ target }: Event) => {
  const link = target instanceof Element ? target.closest("a") : null;
  if (!link || (link.target && link.target !== "_self")) return undefined;
  const isHere =
    link.origin === location.origin &&
    link.pathname === location.pathname &&
    link.search === location.search;
  return isHere ? link : undefined;
};

const topOf = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

export function watchHeadings(
  onReach: (id: string | null, event?: Event) => void,
  shown: () => string | null | undefined,
) {
  let ids: readonly string[] = [];
  let listeners: AbortController | undefined;
  let sizes: ResizeObserver | undefined;
  let arrivals: MutationObserver | undefined;
  let reached: string | null | undefined;
  let isFirst = true;
  let pressed: string | undefined;
  let restsAt: number | undefined;
  let rest: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let watched: readonly Element[] = [];

  const reach = (id: string | null, event?: Event) => {
    if (id === reached) return;
    reached = id;
    onReach(id, event);
  };
  const press = (names: readonly string[], event?: Event) => {
    const id = names.find((name) => ids.includes(name));
    if (id === undefined) return;
    hold(id);
    if (event) reached = shown();
    reach(id, event);
  };
  const release = () => {
    pressed = undefined;
    restsAt = undefined;
    clearTimeout(rest);
  };
  const restSoon = () => {
    clearTimeout(rest);
    if (pressed === undefined || restsAt !== undefined) return;
    rest = setTimeout(() => {
      restsAt = topOf(pressed!);
    }, restAfter);
  };
  const hold = (id: string) => {
    pressed = id;
    restsAt = undefined;
    restSoon();
  };

  const measure = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    const headings = ids.flatMap((id) => {
      const heading = document.getElementById(id);
      return heading && heading.getClientRects().length > 0 ? [heading] : [];
    });
    const [first] = headings;
    if (!first) {
      arrivals!.observe(document.documentElement, { childList: true, subtree: true });
      return;
    }
    arrivals!.disconnect();
    const scroller = scrollerOf(first);
    watch([scroller, ...headings.map((heading) => heading.parentElement!)]);
    const view = viewOf(scroller);
    const places = headings
      .map((heading) => ({ id: heading.id, top: heading.getBoundingClientRect().top, heading }))
      .toSorted((a, b) => a.top - b.top);
    if (isFirst) {
      isFirst = false;
      const asked = targetOf(location);
      const target = places.find(({ id }) => asked.includes(id));
      if (target && target.top >= view.line - 1 && target.top < view.end) hold(target.id);
    }
    const isMoved = restsAt !== undefined && Math.abs(topOf(pressed!) - restsAt) > 2;
    if (pressed !== undefined && !isMoved) return reach(pressed);
    release();
    if (view.isAtEnd) return reach(places.at(-1)!.id);
    const last = places.findLast(
      ({ top, heading }) =>
        top <= view.line + sizeOf(getComputedStyle(heading).scrollMarginTop) + slack,
    );
    reach(last?.id ?? null);
  };
  const measureSoon = () => {
    frame ||= requestAnimationFrame(measure);
  };
  const watch = (elements: readonly Element[]) => {
    const next = [...new Set(elements)];
    const isSame =
      next.length === watched.length && next.every((element, index) => element === watched[index]);
    if (isSame) return;
    watched = next;
    sizes!.disconnect();
    for (const element of next) sizes!.observe(element);
  };

  const start = () => {
    listeners = new AbortController();
    const { signal } = listeners;
    sizes = new ResizeObserver(measureSoon);
    arrivals = new MutationObserver(measureSoon);
    reached = shown();
    const passive = { capture: true, passive: true, signal };
    document.addEventListener(
      "scroll",
      () => {
        restSoon();
        measureSoon();
      },
      passive,
    );
    addEventListener("resize", measureSoon, { signal });
    addEventListener("hashchange", () => press(targetOf(location)), { signal });
    for (const type of byHand) document.addEventListener(type, release, passive);
    document.addEventListener(
      "click",
      (event) => {
        const link = linkIn(event);
        const { button, altKey, ctrlKey, metaKey, shiftKey } = event;
        if (link && button === 0 && !altKey && !ctrlKey && !metaKey && !shiftKey)
          press(targetOf(link), event);
      },
      { capture: true, signal },
    );
    restSoon();
  };

  return {
    follow(next: readonly string[]) {
      ids = next;
      if (pressed !== undefined && !ids.includes(pressed)) release();
      if (!listeners) start();
      measure();
    },
    stop() {
      listeners?.abort();
      listeners = undefined;
      clearTimeout(rest);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      sizes?.disconnect();
      arrivals?.disconnect();
      watched = [];
    },
  };
}
