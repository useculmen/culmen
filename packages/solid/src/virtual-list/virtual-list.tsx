import {
  For,
  createEffect,
  createMemo,
  createSignal,
  flush,
  merge,
  omit,
  onCleanup,
  onSettled,
  untrack,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import { createRowKeys, createRowLayout, type RowPlace } from "@culmen/core/engines/grid";
import type spec from "@culmen/core/specs/virtual-list";
import { isReactiveList } from "../reactive-list.ts";

type VirtualListSpecProps = SpecProps<typeof spec>;

export interface VirtualListProps<T>
  extends
    VirtualListSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, "role" | "children" | "ref"> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: Accessor<T>) => JSX.Element;
  estimateSize?: number;
  overscan?: number;
  onStartReached?: () => void;
  onEndReached?: () => void;
}

export interface RowsView {
  topKey: () => string | undefined;
  scrollTo: (key: string) => void;
}

export interface VirtualRowsProps<T> extends VirtualListProps<T> {
  held?: readonly string[];
  following?: boolean;
  onFollowingChange?: (following: boolean) => void;
  view?: (view: RowsView) => void;
}

function Item(props: {
  key: string;
  position: number;
  count: number;
  skip: number;
  observe: (element: HTMLElement, key: string) => () => void;
  children: JSX.Element;
}) {
  let element!: HTMLDivElement;
  onSettled(() => props.observe(element, props.key));
  return (
    <div
      ref={element}
      class="culmen-virtual-list__item"
      role="listitem"
      aria-posinset={props.position}
      aria-setsize={props.count}
      style={props.skip > 0 ? { "--culmen-virtual-list-skip": `${props.skip}px` } : undefined}
    >
      {props.children}
    </div>
  );
}

export function VirtualRows<T>(props: VirtualRowsProps<T>) {
  const merged = merge({ startAt: "start", estimateSize: 40, overscan: 4 } as const, props);
  const rest = omit(
    merged,
    "startAt",
    "items",
    "itemKey",
    "children",
    "estimateSize",
    "overscan",
    "onStartReached",
    "onEndReached",
    "held",
    "following",
    "onFollowingChange",
    "view",
    "class",
  );
  const rowKeys = createRowKeys();
  let layout = createRowLayout({ estimate: untrack(() => merged.estimateSize) });
  const [view, setView] = createSignal({ size: 0 });
  const [measures, setMeasures] = createSignal(0);
  const [focused, setFocused] = createSignal<string | null>(null);
  let viewport!: HTMLDivElement;
  let applied = 0;
  let place: RowPlace | undefined;
  const sticks = untrack(() => merged.following !== undefined || merged.startAt === "end");
  let endOf: readonly string[] | null | undefined = untrack(() =>
    sticks && merged.following !== false ? null : undefined,
  );

  let shown: readonly string[] = [];
  let hidden = true;
  const target = (all: readonly string[]) =>
    (sticks ? endOf !== undefined : endOf === all)
      ? Math.max(0, layout.size() - (viewport?.clientHeight ?? 0))
      : place && layout.scrollTopFor(place);
  const followReader = () => {
    if (!viewport?.clientHeight) {
      hidden = true;
      return false;
    }
    const top = viewport.scrollTop;
    if (hidden) {
      hidden = false;
      applied = top;
      return true;
    }
    if (Math.abs(top - applied) < 1) return false;
    place = layout.placeAt(top);
    endOf = layout.size() - top - viewport.clientHeight <= 2 ? shown : undefined;
    applied = top;
    report();
    return true;
  };

  const follow = (following: boolean | undefined) => {
    if (following === undefined || following === (endOf !== undefined)) return;
    endOf = following ? shown : undefined;
    if (!following && !hidden) place = layout.placeAt(viewport.scrollTop);
    setMeasures((count) => count + 1);
  };
  const given = () => untrack(() => merged.following);
  const tellFollowing = () => {
    const isAtEnd = endOf !== undefined;
    if (disposed || isAtEnd === given()) return;
    props.onFollowingChange?.(isAtEnd);
    flush();
    follow(given());
  };
  const report = () => {
    if (given() !== undefined) queueMicrotask(tellFollowing);
  };
  createEffect(() => merged.following, follow);

  const keys = createMemo(() => {
    const { items, itemKey } = merged;
    const next = isReactiveList(items) ? items.map(itemKey) : rowKeys(items, itemKey);
    followReader();
    const nextLayout = layout.withRows(next);
    place &&= layout.placeAmong(place, nextLayout, viewport?.clientHeight ?? 0);
    layout = nextLayout;
    shown = next;
    return next;
  });

  const range = createMemo(() => {
    const all = keys();
    measures();
    followReader();
    const { size } = view();
    const total = layout.size();
    const wanted = target(all);
    const top = Math.max(0, Math.min(wanted ?? applied, total - size));
    const { start, end } = layout.window({
      scrollTop: top,
      viewportSize: size,
      overscan: merged.overscan,
    });
    const indexes = Array.from({ length: end - start }, (_, at) => start + at);
    const kept = [...new Set([focused(), ...(merged.held ?? [])])]
      .map((key) => (key === null ? -1 : layout.indexOf(key)))
      .toSorted((a, b) => a - b);
    indexes.unshift(...kept.filter((index) => index !== -1 && index < start));
    indexes.push(...kept.filter((index) => index >= end));
    const rows = indexes.map((index, at) => ({
      key: all[index]!,
      item: merged.items[index]!,
      index,
      skip: layout.offsetOf(index) - layout.offsetOf(at === 0 ? 0 : indexes[at - 1]! + 1),
    }));
    return {
      rows,
      start,
      end,
      count: all.length,
      top,
      total,
      size,
      held: place !== undefined && layout.scrollTopFor(place) === top,
    };
  });

  createEffect(range, ({ top, held }) => {
    if (hidden) return;
    if (Math.abs(viewport.scrollTop - top) >= 1) viewport.scrollTop = top;
    applied = viewport.scrollTop;
    if (!held)
      queueMicrotask(() => {
        if (!disposed && !hidden && !untrack(range).held) place = layout.placeAt(applied);
      });
  });

  const read = () => {
    const { clientHeight: size } = viewport;
    if (followReader() || (size > 0 && size !== untrack(view).size)) setView({ size });
  };

  const jump = (event: KeyboardEvent) => {
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (event.target !== viewport || modified || !["Home", "End"].includes(event.key)) return;
    event.preventDefault();
    followReader();
    const fits = layout.size() <= viewport.clientHeight && merged.following === undefined;
    endOf = event.key === "End" || fits ? shown : undefined;
    place = shown.length > 0 ? { key: shown[0]!, offset: 0 } : undefined;
    setView({ size: viewport.clientHeight });
    report();
  };

  untrack(() => merged.view)?.({
    topKey: () => layout.placeAt(viewport.scrollTop)?.key,
    scrollTo: (key) => {
      followReader();
      const wanted = layout.placeInView(key, viewport.scrollTop, viewport.clientHeight);
      if (hidden || !wanted) return;
      endOf = undefined;
      place = wanted;
      setView({ size: viewport.clientHeight });
      report();
    },
  });

  const names = new WeakMap<Element, string>();
  let sizes: ResizeObserver | undefined;
  let scheduled = 0;
  const holdPlace = () => {
    const wanted = target(shown);
    if (wanted !== undefined) viewport.scrollTop = wanted;
    applied = viewport.scrollTop;
    scheduled ||= requestAnimationFrame(() => {
      scheduled = 0;
      setMeasures((count) => count + 1);
    });
  };
  const observe = (element: HTMLElement, key: string) => {
    names.set(element, key);
    sizes ??= new ResizeObserver((entries) => {
      let changed = followReader();
      if (hidden) return;
      for (const { target: row, borderBoxSize } of entries)
        if (row.isConnected)
          changed = layout.measure(names.get(row)!, borderBoxSize[0]!.blockSize) || changed;
      if (changed) holdPlace();
    });
    const observer = sizes;
    observer.observe(element);
    if (!hidden && layout.measure(key, element.getBoundingClientRect().height))
      setMeasures((count) => count + 1);
    return () => observer.unobserve(element);
  };
  let disposed = false;
  onCleanup(() => {
    disposed = true;
    sizes?.disconnect();
    if (scheduled) cancelAnimationFrame(scheduled);
  });

  const near = createMemo(() => {
    const { start, end, count, size } = range();
    const ready = size > 0 && count > 0;
    return `${ready && start === 0 ? count : ""}/${ready && end === count ? count : ""}`;
  });
  let asked = ["", ""];
  createEffect(near, (next) => {
    const [start = "", end = ""] = next.split("/");
    const [askedStart, askedEnd] = asked;
    asked = [start || askedStart!, end || askedEnd!];
    queueMicrotask(() => {
      if (disposed) return;
      if (start && start !== askedStart) props.onStartReached?.();
      if (end && end !== askedEnd) props.onEndReached?.();
    });
  });

  onSettled(() => {
    const box = new ResizeObserver(read);
    box.observe(viewport);
    read();
    viewport.addEventListener("scroll", read, { passive: true });
    viewport.addEventListener("keydown", jump);
    return () => {
      box.disconnect();
      viewport.removeEventListener("scroll", read);
      viewport.removeEventListener("keydown", jump);
    };
  });

  return (
    <div
      {...rest}
      ref={viewport}
      class={["culmen-virtual-list", merged.class]}
      role="list"
      tabindex="0"
    >
      <div
        class="culmen-virtual-list__content"
        role="presentation"
        style={
          range().total > 0 ? { "--culmen-virtual-list-size": `${range().total}px` } : undefined
        }
      >
        <For each={range().rows} keyed={(row) => row.key}>
          {(row) => {
            const item = createMemo(() => row().item);
            return (
              <Item
                key={row().key}
                position={row().index + 1}
                count={range().count}
                skip={row().skip}
                observe={(element, key) => {
                  const enter = () => setFocused(key);
                  const leave = () => {
                    const { activeElement } = element.getRootNode() as Document;
                    if (!element.contains(activeElement))
                      setFocused((now) => (now === key ? null : now));
                  };
                  element.addEventListener("focusin", enter);
                  element.addEventListener("focusout", leave);
                  return observe(element, key);
                }}
              >
                {merged.children(item)}
              </Item>
            );
          }}
        </For>
      </div>
    </div>
  );
}

export function VirtualList<T>(props: VirtualListProps<T>) {
  return <VirtualRows {...props} />;
}
