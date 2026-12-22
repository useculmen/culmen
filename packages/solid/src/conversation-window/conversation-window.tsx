import {
  For,
  createEffect,
  createMemo,
  createSignal,
  merge,
  omit,
  onCleanup,
  onSettled,
  untrack,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  conversationMessages,
  followScroll,
  scrollToEnd,
  turnOffset,
  windowConversation,
} from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export interface ConversationWindowProps<T> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: Accessor<T>) => JSX.Element;
  estimateSize?: number;
  overscan?: number;
  jumpLabel?: string;
}

interface Anchor {
  key: string;
  offset: number;
}

function Item(props: {
  key: string;
  observe: (element: HTMLElement) => () => void;
  children: JSX.Element;
}) {
  let element!: HTMLDivElement;
  onSettled(() => props.observe(element));
  return (
    <div ref={element} class="culmen-conversation-window__item" data-key={props.key}>
      {props.children}
    </div>
  );
}

export function ConversationWindow<T>(props: ConversationWindowProps<T>) {
  const { t } = useMessages(conversationMessages);
  const merged = merge({ estimateSize: 96, overscan: 4 } as const, props);
  const rest = omit(
    merged,
    "items",
    "itemKey",
    "children",
    "estimateSize",
    "overscan",
    "jumpLabel",
    "class",
  );
  const [away, setAway] = createSignal(false);
  const [view, setView] = createSignal<{
    top: number;
    size: number;
    gap: number;
    anchor: Anchor | undefined;
  }>({ top: 0, size: 0, gap: 0, anchor: undefined });
  const [measured, setMeasured] = createSignal<ReadonlyMap<string, number>>(new Map());
  let viewport!: HTMLDivElement;
  let content!: HTMLDivElement;
  let scrolling = false;
  let shift = 0;

  const range = createMemo(() => {
    const known = measured();
    const { top, size, gap, anchor } = view();
    const keys = merged.items.map(merged.itemKey);
    const sizes = keys.map((key) => known.get(key) ?? merged.estimateSize);
    const anchored = anchor ? keys.indexOf(anchor.key) : -1;
    return windowConversation(
      sizes,
      gap,
      anchored === -1 ? top : turnOffset(sizes, gap, anchored) - anchor!.offset,
      size,
      merged.overscan,
    );
  });
  const visible = createMemo(() => merged.items.slice(range().start, range().end));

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
  const read = () =>
    setView({
      top: viewport.scrollTop + shift,
      size: viewport.clientHeight,
      gap: parseFloat(getComputedStyle(content).rowGap) || 0,
      anchor: firstInView(),
    });

  const shiftContent = (next: number) => {
    shift = next;
    content.style.translate = next === 0 ? "" : `0 ${-next}px`;
  };
  const applyShift = () => {
    if (shift === 0) return;
    const top = viewport.scrollTop + shift;
    shiftContent(0);
    viewport.scrollTop = top;
  };
  const moveBy = (distance: number) => {
    shiftContent(shift + distance);
    if (!scrolling || viewport.scrollTop + shift < 0) applyShift();
  };

  const holdPlace = (scrolledTo: number) => {
    const { top, anchor } = untrack(view);
    if (!untrack(away)) {
      if (scrolledTo < top) return;
      shiftContent(0);
      scrollToEnd(viewport);
      return;
    }
    if (!anchor) {
      if (firstInView()) read();
      return;
    }
    const element = [...content.children].find(
      (item) => (item as HTMLElement).dataset["key"] === anchor.key,
    );
    if (!element) return;
    const moved = offsetInView(element) - (anchor.offset - (scrolledTo - top));
    if (Math.abs(moved) < 1) return;
    moveBy(moved);
    read();
  };

  const pending = new Map<string, number>();
  let scheduled = 0;
  const commit = () => {
    scheduled = 0;
    const updates = [...pending];
    pending.clear();
    setMeasured((current) => new Map([...current, ...updates]));
  };
  let sizes: ResizeObserver | undefined;
  const observe = (element: HTMLElement) => {
    sizes ??= new ResizeObserver((entries) => {
      for (const entry of entries)
        pending.set(
          (entry.target as HTMLElement).dataset["key"]!,
          entry.borderBoxSize[0]!.blockSize,
        );
      holdPlace(viewport.scrollTop + shift);
      scheduled ||= requestAnimationFrame(commit);
    });
    const observer = sizes;
    observer.observe(element);
    return () => observer.unobserve(element);
  };
  onCleanup(() => {
    sizes?.disconnect();
    if (scheduled) cancelAnimationFrame(scheduled);
  });

  createEffect(() => {
    range();
    return (viewport?.scrollTop ?? 0) + shift;
  }, holdPlace);

  onSettled(() => {
    const stop = followScroll(viewport, content, (following) => setAway(!following));
    const box = new ResizeObserver(() => {
      holdPlace(viewport.scrollTop + shift);
      read();
    });
    box.observe(viewport);
    read();
    const onScroll = () => {
      scrolling = "onscrollend" in viewport;
      read();
    };
    const onScrollEnd = () => {
      scrolling = false;
      applyShift();
      read();
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("scrollend", onScrollEnd);
    return () => {
      stop();
      box.disconnect();
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("scrollend", onScrollEnd);
    };
  });

  return (
    <div
      class={["culmen-conversation", "culmen-conversation-window", merged.class]}
      data-scrolled-away={away() ? "" : undefined}
    >
      <div {...rest} ref={viewport} class="culmen-conversation__viewport" role="log" tabindex="0">
        <div
          ref={content}
          class="culmen-conversation__content"
          style={
            range().before + range().after > 0
              ? {
                  "--culmen-conversation-window-before": `${range().before}px`,
                  "--culmen-conversation-window-after": `${range().after}px`,
                }
              : undefined
          }
        >
          <For each={visible()} keyed={(item) => merged.itemKey(item)}>
            {(item) => (
              <Item key={merged.itemKey(item())} observe={observe}>
                {merged.children(item)}
              </Item>
            )}
          </For>
        </div>
      </div>
      <button
        class="culmen-conversation__jump"
        type="button"
        hidden={!away()}
        onClick={() => {
          scrollToEnd(viewport);
          viewport.focus({ preventScroll: true });
        }}
      >
        {merged.jumpLabel ?? t("conversation.jump")}
      </button>
    </div>
  );
}
