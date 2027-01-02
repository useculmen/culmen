import { isComposingKey } from "@culmen/core/controls";
import {
  For,
  Show,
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
import {
  followScroll,
  formatDay,
  isSameDay,
  messageFeedMessages,
  messageOffset,
  readTime,
  scrollToEnd,
  windowMessages,
  type LoadStatus,
  type MessageTime,
} from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import { arrowDownIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler } from "../change.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";
import { Spinner } from "../spinner/spinner.tsx";

export interface MessageFeedProps<T> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: Accessor<T>, previous: Accessor<T | undefined>) => JSX.Element;
  time?: ((item: T) => MessageTime) | undefined;
  unreadFrom?: string | undefined;
  jumpTo?: string | undefined;
  onJump?: ((key: string) => void) | undefined;
  onStartReached?: (() => void) | undefined;
  status?: LoadStatus | undefined;
  describe?: ((item: T) => string | undefined) | undefined;
  announce?: boolean;
  estimateSize?: number;
  overscan?: number;
  jumpLabel?: string;
  connection?: RunConnection;
}

interface Anchor {
  key: string;
  offset: number;
}

const itemClass = "culmen-message-feed__item";

const spokenAtOnce = 3;

const targetDuration = 2000;

const framesToSettle = 4;

function Item(props: {
  key: string;
  observe: (element: HTMLElement) => () => void;
  label: string | undefined;
  tabIndex: number | undefined;
  target: boolean;
  offset: number | undefined;
  divider: string | undefined;
  unread: string | undefined;
  children: JSX.Element;
}) {
  let element!: HTMLDivElement;
  onSettled(() => props.observe(element));
  return (
    <div
      ref={element}
      class={itemClass}
      data-key={props.key}
      data-target={props.target ? "" : undefined}
      data-kept={props.offset === undefined ? undefined : ""}
      role={props.tabIndex === undefined ? undefined : "group"}
      aria-label={props.tabIndex === undefined ? undefined : props.label}
      tabindex={props.tabIndex}
      style={
        props.offset === undefined
          ? undefined
          : { "--culmen-message-feed-offset": `${props.offset}px` }
      }
    >
      <Show when={props.divider ?? props.unread}>
        <p
          class="culmen-message-feed__divider"
          data-unread={props.unread === undefined ? undefined : ""}
        >
          <Show when={props.divider}>
            <span class="culmen-message-feed__day">{props.divider}</span>
          </Show>
          <Show when={props.unread}>
            <span class="culmen-message-feed__unread">{props.unread}</span>
          </Show>
        </p>
      </Show>
      {props.children}
    </div>
  );
}

function LoadProblem(props: { loading: boolean; onRetry: (() => void) | undefined }) {
  const { t } = useMessages(messageFeedMessages);
  return (
    <div class="culmen-message-feed__problem">
      <p class="culmen-message-feed__reason" role="status" ref={createNotice()}>
        {t(props.loading ? "messageFeed.loading" : "messageFeed.loadFailed")}
      </p>
      <Show when={props.onRetry}>
        <Button
          class="culmen-message-feed__retry"
          variant="outline"
          size="sm"
          loading={props.loading}
          onClick={() => props.onRetry?.()}
        >
          {t("messageFeed.tryAgain")}
        </Button>
      </Show>
    </div>
  );
}

export function MessageFeed<T>(props: MessageFeedProps<T>) {
  const { t, locale } = useMessages(messageFeedMessages);
  const merged = merge({ estimateSize: 96, overscan: 4, announce: true } as const, props);
  const rest = omit(
    merged,
    "items",
    "itemKey",
    "children",
    "time",
    "unreadFrom",
    "jumpTo",
    "onJump",
    "onStartReached",
    "status",
    "describe",
    "announce",
    "estimateSize",
    "overscan",
    "jumpLabel",
    "connection",
    "class",
    "onKeyDown",
    "onFocusIn",
    "onFocusOut",
  );
  const [away, setAway] = createSignal(false);
  const [leftAt, setLeftAt] = createSignal<string>();
  const [view, setView] = createSignal<{
    top: number;
    size: number;
    gap: number;
    anchor: Anchor | undefined;
  }>({ top: 0, size: 0, gap: 0, anchor: undefined });
  const known = new Map<string, number>();
  const [measures, setMeasures] = createSignal(0);
  const [target, setTarget] = createSignal<string>();
  const [active, setActive] = createSignal<string>();
  const [kept, setKept] = createSignal<string>();
  const [spoken, setSpoken] = createSignal<{ text: string }>();
  let viewport!: HTMLDivElement;
  let content!: HTMLDivElement;
  let scrolling = false;
  let shift = 0;
  let jump: Anchor | undefined;
  let jumpFrame = 0;
  let targetTimer: ReturnType<typeof setTimeout> | undefined;

  const keys = createMemo(() => merged.items.map(merged.itemKey));
  const places = createMemo(() => new Map(keys().map((key, index) => [key, index])));
  const sizes = createMemo(() => {
    measures();
    return keys().map((key) => known.get(key) ?? merged.estimateSize);
  });
  const range = createMemo(() => {
    const { top, size, gap, anchor } = view();
    const anchored = anchor && places().get(anchor.key);
    return windowMessages(
      sizes(),
      gap,
      anchored === undefined ? top : messageOffset(sizes(), gap, anchored) - anchor!.offset,
      size,
      merged.overscan,
    );
  });
  const keptPlace = createMemo(() => {
    const key = kept();
    const index = key === undefined ? undefined : places().get(key);
    if (index === undefined || (index >= range().start && index < range().end)) return undefined;
    return index;
  });
  const visible = createMemo(() => {
    const { start, end } = range();
    const items = merged.items.slice(start, end);
    const outside = keptPlace();
    if (outside === undefined) return items;
    const item = merged.items[outside]!;
    return outside < start ? [item, ...items] : [...items, item];
  });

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
  const read = () => {
    const size = viewport.clientHeight;
    setView({
      top: viewport.scrollTop + shift,
      size,
      gap: parseFloat(getComputedStyle(content).rowGap) || 0,
      anchor: jump ?? firstInView(),
    });
    if (viewport.scrollTop + shift < size) reachStart();
  };

  const status = () => merged.status ?? "done";
  const isLoading = () => status() === "running";
  const startReached = createMemo(() => merged.onStartReached);
  let reached: string | undefined;
  const reachStart = () => {
    const first = untrack(keys)[0];
    const ask = untrack(() => (status() === "done" ? startReached() : undefined));
    if (first === undefined || first === reached || !ask) return;
    reached = first;
    ask();
  };

  const retry = () => {
    reached = untrack(keys)[0];
    startReached()?.();
  };
  const hasProblem = createMemo<boolean>(
    (had) => status() === "failed" || (had === true && isLoading()),
  );

  createEffect(
    status,
    (now) => {
      if (now !== "running") reached = undefined;
    },
    { defer: true },
  );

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
    if (!jump && !untrack(away)) {
      if (scrolledTo < top) return;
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
    const moved = offsetInView(element) - (anchor.offset - (scrolledTo - top));
    if (Math.abs(moved) < 1) return;
    moveBy(moved);
    if (jump) jump = { key: jump.key, offset: offsetInView(element) };
    read();
  };

  const endJump = () => {
    if (!jump) return;
    jump = undefined;
    cancelAnimationFrame(jumpFrame);
    read();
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
    flush();
    holdPlace(viewport.scrollTop);
  };
  onCleanup(() => {
    if (jumpFrame) cancelAnimationFrame(jumpFrame);
    clearTimeout(targetTimer);
  });

  const pending = new Map<string, number>();
  let scheduled = 0;
  const commit = () => {
    scheduled = 0;
    for (const [key, size] of pending) known.set(key, size);
    pending.clear();
    setMeasures((count) => count + 1);
  };
  let resizes: ResizeObserver | undefined;
  const observe = (element: HTMLElement) => {
    resizes ??= new ResizeObserver((entries) => {
      for (const entry of entries)
        pending.set(
          (entry.target as HTMLElement).dataset["key"]!,
          entry.borderBoxSize[0]!.blockSize,
        );
      holdPlace(viewport.scrollTop + shift);
      scheduled ||= requestAnimationFrame(commit);
    });
    const observer = resizes;
    observer.observe(element);
    return () => observer.unobserve(element);
  };
  onCleanup(() => {
    resizes?.disconnect();
    if (scheduled) cancelAnimationFrame(scheduled);
  });

  createEffect(() => {
    range();
    return (viewport?.scrollTop ?? 0) + shift;
  }, holdPlace);

  onSettled(() => {
    const stop = followScroll(
      viewport,
      content,
      (following) => {
        setLeftAt(following ? undefined : untrack(keys).at(-1));
        setAway(!following);
      },
      { isReleased: () => jump !== undefined },
    );
    const box = new ResizeObserver(() => {
      holdPlace(viewport.scrollTop + shift);
      read();
    });
    box.observe(viewport);
    read();
    const onScroll = () => {
      scrolling = !jump && "onscrollend" in viewport;
      read();
    };
    const onScrollEnd = () => {
      scrolling = false;
      applyShift();
      read();
    };
    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("scrollend", onScrollEnd);
    viewport.addEventListener("wheel", endJump, { passive: true });
    viewport.addEventListener("pointerdown", endJump);
    return () => {
      stop();
      box.disconnect();
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("scrollend", onScrollEnd);
      viewport.removeEventListener("wheel", endJump);
      viewport.removeEventListener("pointerdown", endJump);
    };
  });

  const focusItem = (key: string) => {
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
  };

  createEffect(
    () => {
      const key = merged.jumpTo;
      return key !== undefined && places().has(key) ? key : undefined;
    },
    (key) => {
      if (key === undefined) return;
      const inside = viewport.contains(document.activeElement);
      goTo(key);
      setTarget(key);
      setActive(key);
      clearTimeout(targetTimer);
      targetTimer = setTimeout(() => setTarget(undefined), targetDuration);
      queueMicrotask(() => {
        finishJump();
        untrack(() => merged.onJump)?.(key);
        if (inside && untrack(() => merged.describe))
          elementOf(key)?.focus({ preventScroll: true });
      });
    },
  );

  createEffect(
    () => {
      const focused = viewport?.ownerDocument.activeElement;
      return (
        !(hasProblem() && startReached()) &&
        !!focused?.closest(".culmen-message-feed__retry") &&
        viewport.parentElement!.contains(focused)
      );
    },
    (isLost) => {
      if (!isLost) return;
      const key = untrack(() => (merged.describe ? stop() : undefined));
      ((key !== undefined && elementOf(key)) || viewport).focus({ preventScroll: true });
    },
  );

  let last = untrack(() => keys().at(-1));
  createEffect(
    () => {
      const all = keys();
      const from = last === undefined ? undefined : places().get(last);
      const texts: string[] = [];
      if (merged.describe && from !== undefined)
        for (const item of merged.items.slice(from + 1)) {
          const text = merged.describe(item);
          if (text === undefined) break;
          texts.push(text);
        }
      return {
        texts,
        next: merged.describe && from !== undefined ? all[from + texts.length] : all.at(-1),
      };
    },
    ({ texts, next }) => {
      last = next;
      if (texts.length === 0 || !merged.announce) return;
      setSpoken({
        text:
          texts.length > spokenAtOnce
            ? t("messageFeed.newMessages", { count: texts.length })
            : texts.join(" "),
      });
    },
  );

  const stop = createMemo(() => {
    const shown = visible().map(merged.itemKey);
    const key = active();
    return key !== undefined && shown.includes(key) ? key : shown.at(-1);
  });
  const arrived = createMemo(() => {
    const from = leftAt();
    const place = from === undefined ? undefined : places().get(from);
    return place === undefined ? 0 : keys().length - 1 - place;
  });
  const jumpText = () =>
    arrived() > 0
      ? t("messageFeed.newMessages", { count: arrived() })
      : (merged.jumpLabel ?? t("messageFeed.jump"));
  const previousOf = (item: T) => merged.items[places().get(merged.itemKey(item))! - 1];
  const dayOf = (item: T) => {
    if (!merged.time) return undefined;
    const time = readTime(merged.time(item));
    if (!time) return undefined;
    const previous = previousOf(item);
    return previous !== undefined && isSameDay(merged.time(previous), time)
      ? undefined
      : formatDay(time, locale());
  };

  return (
    <div
      class={["culmen-conversation", "culmen-message-feed", merged.class]}
      data-scrolled-away={away() ? "" : undefined}
    >
      <Show when={hasProblem()}>
        <LoadProblem loading={isLoading()} onRetry={startReached() && retry} />
      </Show>
      <div
        {...rest}
        ref={viewport}
        class="culmen-conversation__viewport"
        role="log"
        aria-live={merged.describe ? "off" : undefined}
        aria-busy={isLoading() ? "true" : undefined}
        tabindex={merged.describe ? "-1" : "0"}
        onFocusIn={(event) => {
          callHandler(merged.onFocusIn, event);
          const key = (event.target as Element).closest<HTMLElement>(`.${itemClass}`)?.dataset[
            "key"
          ];
          if (key !== undefined) setActive(key);
          setKept(key);
        }}
        onFocusOut={(event) => {
          callHandler(merged.onFocusOut, event);
          const left = event.target as Element;
          const message = left.closest(`.${itemClass}`);
          const isInMessage =
            event.relatedTarget instanceof Node && message?.contains(event.relatedTarget);
          const hasLeft = left.ownerDocument.activeElement !== left;
          if (hasLeft && !isInMessage) setKept(undefined);
        }}
        onKeyDown={(event) => {
          callHandler(merged.onKeyDown, event);
          if (!merged.describe || event.defaultPrevented) return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          const element = (event.target as Element).closest<HTMLElement>(`.${itemClass}`);
          if (!element) return;
          if (event.target !== element) {
            if (event.key === "Escape" && !isComposingKey(event))
              element.focus({ preventScroll: true });
            return;
          }
          const place = places().get(element.dataset["key"]!)!;
          const next = {
            ArrowDown: place + 1,
            ArrowUp: place - 1,
            Home: 0,
            End: keys().length - 1,
          }[event.key];
          if (next === undefined || keys()[next] === undefined) return;
          const { top, bottom } = element.getBoundingClientRect();
          const edge = viewport.getBoundingClientRect();
          if (event.key === "ArrowDown" && bottom > edge.bottom + 1) return;
          if (event.key === "ArrowUp" && top < edge.top - 1) return;
          event.preventDefault();
          focusItem(keys()[next]!);
        }}
      >
        <div
          ref={content}
          class="culmen-conversation__content"
          style={
            range().before + range().after > 0
              ? {
                  "--culmen-message-feed-before": `${range().before}px`,
                  "--culmen-message-feed-after": `${range().after}px`,
                }
              : undefined
          }
        >
          <For each={visible()} keyed={(item) => merged.itemKey(item)}>
            {(item) => (
              <Item
                key={merged.itemKey(item())}
                observe={observe}
                label={merged.describe?.(item())}
                tabIndex={
                  merged.describe ? (stop() === merged.itemKey(item()) ? 0 : -1) : undefined
                }
                target={target() === merged.itemKey(item())}
                offset={
                  keptPlace() !== undefined && kept() === merged.itemKey(item())
                    ? messageOffset(sizes(), view().gap, keptPlace()!)
                    : undefined
                }
                divider={dayOf(item())}
                unread={
                  merged.unreadFrom === merged.itemKey(item()) ? t("messageFeed.unread") : undefined
                }
              >
                {merged.children(item, () => previousOf(item()))}
              </Item>
            )}
          </For>
        </div>
      </div>
      <Show when={isLoading() && !hasProblem()}>
        <div class="culmen-message-feed__loading">
          <Spinner size="sm" label={t("messageFeed.loading")} />
        </div>
      </Show>
      <ConnectionLine class="culmen-conversation__connection" connection={merged.connection} />
      <IconButton
        class="culmen-conversation__jump"
        icon={arrowDownIcon}
        aria-label={jumpText()}
        variant="outline"
        size="sm"
        data-count={arrived() > 0 ? arrived().toLocaleString(locale()) : undefined}
        hidden={!away()}
        onClick={() => {
          scrollToEnd(viewport);
          const end = keys().at(-1);
          if (merged.describe && end !== undefined) focusItem(end);
          else viewport.focus({ preventScroll: true });
        }}
      />
      <Show when={merged.describe}>
        <LiveRegion>
          <Show when={spoken()} keyed>
            {(message) => <span>{message.text}</span>}
          </Show>
        </LiveRegion>
      </Show>
    </div>
  );
}
