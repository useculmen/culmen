import {
  createRowLayout,
  dropOldSizes,
  type RowLayout,
  type RowPlace,
} from "@culmen/core/engines/grid";
import { flushSync } from "react-dom";

export interface Rows {
  keys: readonly string[];
  layout: RowLayout;
  revision: number;
}

export interface RowRange {
  start: number;
  end: number;
}

export interface ShownList {
  rows: Rows;
  range: RowRange;
  overscan: number;
  following: boolean | undefined;
  onFollowingChange: ((following: boolean) => void) | undefined;
  onStartReached: (() => void) | undefined;
  onEndReached: (() => void) | undefined;
}

export interface ListViewOptions {
  estimateSize: number;
  startsAtEnd: boolean;
  following: boolean | undefined;
  redraw: () => void;
}

const mostRedraws = 20;

const isShort = (distance: number) => Math.abs(distance) < 1;

export function createListView({ estimateSize, startsAtEnd, following, redraw }: ListViewOptions) {
  const sticks = following !== undefined || startsAtEnd;
  const sizes = new Map<string, number>();
  const fresh = new Map<HTMLElement, string>();
  const names = new WeakMap<Element, string>();
  let shown: ShownList;
  let viewport!: HTMLElement;
  let hidden = true;
  let attached = false;
  let size = 0;
  let revision = 0;
  let applied = 0;
  let place: RowPlace | undefined;
  let endOf: Rows | "opening" | undefined = sticks && following !== false ? "opening" : undefined;
  let asked = { start: 0, end: 0 };
  let resizes: ResizeObserver | undefined;
  let scheduled = 0;
  let missed = false;
  let redraws = 0;

  const placeIn = (rows: Rows) =>
    place && shown && shown.rows !== rows
      ? shown.rows.layout.placeAmong(place, rows.keys, size)
      : place;

  const topIn = (rows: Rows) => {
    const isAtEnd = sticks ? endOf !== undefined : endOf === rows;
    const held = placeIn(rows);
    const wanted = isAtEnd ? undefined : ((held && rows.layout.scrollTopFor(held)) ?? applied);
    const last = Math.max(0, rows.layout.size() - size);
    return wanted === undefined ? last : Math.max(0, Math.min(wanted, last));
  };

  const rangeOf = (rows: Rows, overscan: number): RowRange =>
    rows.layout.window({ scrollTop: topIn(rows), viewportSize: size, overscan });

  const followReader = () => {
    const height = viewport.clientHeight;
    if (height === 0) {
      hidden = true;
      return false;
    }
    size = height;
    const top = viewport.scrollTop;
    if (hidden) {
      hidden = false;
      applied = top;
      return true;
    }
    const wasCut = top < applied && isShort(viewport.scrollHeight - height - top);
    if (wasCut) applied = top;
    if (isShort(top - applied)) return false;
    const { layout } = shown.rows;
    place = layout.placeAt(top);
    endOf = layout.size() - top - height <= 2 ? shown.rows : undefined;
    applied = top;
    report();
    return true;
  };

  const follow = () => {
    const { rows, following: wanted } = shown;
    if (wanted === undefined || wanted === (endOf !== undefined)) return false;
    endOf = wanted ? rows : undefined;
    if (!wanted && !hidden) place = rows.layout.placeAt(viewport.scrollTop);
    return true;
  };

  const report = () => {
    if (shown.following === undefined) return;
    queueMicrotask(() => {
      const isAtEnd = endOf !== undefined;
      if (!attached || isAtEnd === shown.following) return;
      flushSync(() => shown.onFollowingChange?.(isAtEnd));
      if (follow()) flushSync(redraw);
    });
  };

  const measure = (key: string, height: number) => {
    if (sizes.get(key) !== height) revision += 1;
    sizes.set(key, height);
    return shown.rows.layout.measure(key, height);
  };

  const scrollToPlace = () => {
    const { layout } = shown.rows;
    const top = topIn(shown.rows);
    if (!isShort(viewport.scrollTop - top)) viewport.scrollTop = top;
    applied = viewport.scrollTop;
    const held = place && layout.scrollTopFor(place);
    if (held === undefined || !isShort(held - top)) place = layout.placeAt(applied);
  };

  const askForMore = () => {
    const count = shown.rows.keys.length;
    const { start, end } = shown.range;
    const next = {
      start: start === 0 && count > 0 ? count : asked.start,
      end: end === count && count > 0 ? count : asked.end,
    };
    if (next.start === asked.start && next.end === asked.end) return;
    queueMicrotask(() => {
      if (!attached) return;
      const before = asked;
      asked = next;
      if (next.start !== before.start) shown.onStartReached?.();
      if (next.end !== before.end) shown.onEndReached?.();
    });
  };

  const needsDrawing = () => {
    const { rows, range, overscan } = shown;
    const { start, end } = rangeOf(rows, overscan);
    return start !== range.start || end !== range.end;
  };

  const settle = () => {
    scrollToPlace();
    askForMore();
  };

  const read = () => {
    followReader();
    if (hidden) return;
    if (needsDrawing()) flushSync(redraw);
    else settle();
  };

  const redrawNextFrame = () => {
    scheduled ||= requestAnimationFrame(() => {
      scheduled = 0;
      redraws = 0;
      flushSync(redraw);
    });
  };

  const holdPlace = () => {
    viewport.scrollTop = topIn(shown.rows);
    applied = viewport.scrollTop;
    redrawNextFrame();
  };

  return {
    rowsFor: (keys: readonly string[]): Rows => {
      const layout = createRowLayout({ estimate: estimateSize });
      for (const [key, height] of sizes) layout.measure(key, height);
      layout.setRows(keys);
      return { keys, layout, revision };
    },
    rangeOf,
    show: (next: ShownList) => {
      const isStale = shown?.rows !== next.rows && next.rows.revision !== revision;
      followReader();
      place = placeIn(next.rows);
      const wasFollowing = shown?.following;
      shown = next;
      if (wasFollowing !== next.following) follow();
      dropOldSizes(sizes, next.rows.keys);
      const added = [...fresh];
      fresh.clear();
      if (hidden) return;
      let changed = missed;
      missed = false;
      if (isStale) for (const [key, height] of sizes) changed = measure(key, height) || changed;
      for (const [element, key] of added)
        changed = measure(key, element.getBoundingClientRect().height) || changed;
      if (!changed && !needsDrawing()) {
        redraws = 0;
        settle();
      } else if (redraws < mostRedraws) {
        redraws += 1;
        redraw();
      } else redrawNextFrame();
    },
    observe: (element: HTMLElement, key: string) => {
      names.set(element, key);
      fresh.set(element, key);
      resizes ??= new ResizeObserver((entries) => {
        let changed = followReader();
        if (hidden) return;
        for (const { target, borderBoxSize } of entries)
          if (target.isConnected)
            changed = measure(names.get(target)!, borderBoxSize[0]!.blockSize) || changed;
        if (changed) holdPlace();
      });
      const observer = resizes;
      observer.observe(element);
      return () => {
        fresh.delete(element);
        observer.unobserve(element);
      };
    },
    attach: (element: HTMLElement) => {
      viewport = element;
      attached = true;
      const box = new ResizeObserver(read);
      box.observe(viewport);
      viewport.addEventListener("scroll", read, { passive: true });
      return () => {
        attached = false;
        hidden = true;
        box.disconnect();
        viewport.removeEventListener("scroll", read);
        missed ||= scheduled !== 0;
        cancelAnimationFrame(scheduled);
        scheduled = 0;
      };
    },
    jump: (to: "Home" | "End") => {
      followReader();
      if (hidden) return;
      const { rows, following: wanted } = shown;
      const fits = rows.layout.size() <= size && wanted === undefined;
      endOf = to === "End" || fits ? rows : undefined;
      place = rows.keys.length > 0 ? { key: rows.keys[0]!, offset: 0 } : undefined;
      if (needsDrawing()) redraw();
      else settle();
      report();
    },
    topKey: () => shown.rows.layout.placeAt(viewport.scrollTop)?.key,
    scrollTo: (key: string) => {
      followReader();
      const wanted = shown.rows.layout.placeInView(key, viewport.scrollTop, size);
      if (hidden || !wanted) return;
      endOf = undefined;
      place = wanted;
      if (needsDrawing()) redraw();
      else settle();
      report();
    },
  };
}
