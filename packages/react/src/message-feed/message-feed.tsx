"use client";

import { isComposingKey } from "@culmen/core/controls";
import {
  formatDay,
  isSameDay,
  messageFeedMessages,
  messageOffset,
  readTime,
  scrollToEnd,
  windowMessages,
} from "@culmen/core";
import { arrowDownIcon } from "@culmen/icons";
import {
  Component,
  memo,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useHydrated } from "../hydrated.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useNotice } from "../speak.ts";
import { Spinner } from "../spinner/spinner.tsx";
import { createFeedView, firstView, itemClass, keyOf } from "./feed-view.ts";
import type { MessageFeedProps } from "./types.ts";

const spokenAtOnce = 3;

class BeforeChange extends Component<{ of: object; run: () => void }> {
  override getSnapshotBeforeUpdate() {
    this.props.run();
    return null;
  }
  override componentDidUpdate() {}
  override render() {
    return null;
  }
}

interface ItemProps<T> {
  id: string;
  item: T;
  previous: T | undefined;
  observe: (element: HTMLElement) => () => void;
  label: string | undefined;
  tabIndex: number | undefined;
  isTarget: boolean;
  offset: number | undefined;
  divider: string | undefined;
  unread: string | undefined;
  children: (item: T, previous: T | undefined) => ReactNode;
}

function FeedItem<T>({
  id,
  item,
  previous,
  observe,
  label,
  tabIndex,
  isTarget,
  offset,
  divider,
  unread,
  children,
}: ItemProps<T>) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => observe(element.current!), [observe]);
  return (
    <div
      ref={element}
      className={itemClass}
      data-key={id}
      data-target={isTarget ? "" : undefined}
      data-kept={offset === undefined ? undefined : ""}
      role={tabIndex === undefined ? undefined : "group"}
      aria-label={tabIndex === undefined ? undefined : label}
      tabIndex={tabIndex}
      style={
        offset === undefined
          ? undefined
          : ({ "--culmen-message-feed-offset": `${offset}px` } as CSSProperties)
      }
    >
      {(divider ?? unread) && (
        <p
          className="culmen-message-feed__divider"
          data-unread={unread === undefined ? undefined : ""}
        >
          {divider && <span className="culmen-message-feed__day">{divider}</span>}
          {unread && <span className="culmen-message-feed__unread">{unread}</span>}
        </p>
      )}
      {children(item, previous)}
    </div>
  );
}

const Item = memo(FeedItem) as typeof FeedItem;

function LoadProblem({
  loading,
  onRetry,
  onRetryGone,
}: {
  loading: boolean;
  onRetry: (() => void) | undefined;
  onRetryGone: (button: HTMLButtonElement) => () => void;
}) {
  const { t } = useMessages(messageFeedMessages);
  const reason = useNotice<HTMLParagraphElement>();
  return (
    <div className="culmen-message-feed__problem">
      <p className="culmen-message-feed__reason" role="status" ref={reason}>
        {t(loading ? "messageFeed.loading" : "messageFeed.loadFailed")}
      </p>
      {onRetry && (
        <Button
          ref={onRetryGone}
          className="culmen-message-feed__retry"
          variant="outline"
          size="sm"
          loading={loading}
          onClick={onRetry}
        >
          {t("messageFeed.tryAgain")}
        </Button>
      )}
    </div>
  );
}

export function MessageFeed<T>({
  items,
  itemKey,
  children,
  time,
  unreadFrom,
  jumpTo,
  onJump,
  onStartReached,
  status = "done",
  describe,
  announce = true,
  estimateSize = 96,
  overscan = 4,
  jumpLabel,
  connection,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: MessageFeedProps<T>) {
  const { t, locale } = useMessages(messageFeedMessages);
  const [view, setView] = useState(firstView);
  const [measured, setMeasured] = useState<{ sizes: ReadonlyMap<string, number> }>(() => ({
    sizes: new Map(),
  }));
  const [{ away, leftAt }, setPlace] = useState<{ away: boolean; leftAt: string | undefined }>({
    away: false,
    leftAt: undefined,
  });
  const [target, setTarget] = useState<string>();
  const [active, setActive] = useState<string>();
  const [kept, setKept] = useState<string>();
  const [hadProblem, setHadProblem] = useState(status === "failed");
  const isLoading = status === "running";
  const hasProblem = status === "failed" || (hadProblem && isLoading);
  if (hasProblem !== hadProblem) setHadProblem(hasProblem);
  const [feed] = useState(() =>
    createFeedView({
      onView: setView,
      onMeasure: (sizes) => setMeasured({ sizes }),
      onAway: (next, lastKey) => setPlace({ away: next, leftAt: next ? lastKey : undefined }),
      onTarget: (key) => {
        setTarget(key);
        if (key !== undefined) setActive(key);
      },
      onFocused: setKept,
    }),
  );
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(viewport, ref), [ref]);

  const keys = useMemo(() => items.map(itemKey), [items, itemKey]);
  const places = useMemo(() => new Map(keys.map((key, index) => [key, index])), [keys]);
  const sizes = useMemo(
    () => keys.map((key) => measured.sizes.get(key) ?? estimateSize),
    [keys, measured, estimateSize],
  );
  const range = useMemo(() => {
    const { top, size, gap, anchor } = view;
    const anchored = anchor && places.get(anchor.key);
    return windowMessages(
      sizes,
      gap,
      anchored === undefined ? top : messageOffset(sizes, gap, anchored) - anchor!.offset,
      size,
      overscan,
    );
  }, [sizes, view, places, overscan]);

  const [spoken, setSpoken] = useState({ id: 0, text: "", last: keys.at(-1) });
  const from = spoken.last === undefined ? undefined : places.get(spoken.last);
  const texts: string[] = [];
  if (describe && from !== undefined)
    for (const item of items.slice(from + 1)) {
      const text = describe(item);
      if (text === undefined) break;
      texts.push(text);
    }
  const last = describe && from !== undefined ? keys[from + texts.length] : keys.at(-1);
  if (last !== spoken.last)
    setSpoken(
      texts.length === 0 || !announce
        ? { ...spoken, last }
        : {
            id: spoken.id + 1,
            text:
              texts.length > spokenAtOnce
                ? t("messageFeed.newMessages", { count: texts.length })
                : texts.join(" "),
            last,
          },
    );

  const { start, end, before, after } = range;
  const placeOfKept = kept === undefined ? undefined : places.get(kept);
  const outside =
    placeOfKept !== undefined && (placeOfKept < start || placeOfKept >= end)
      ? placeOfKept
      : undefined;
  const visible = Array.from({ length: end - start }, (_, index) => start + index);
  if (outside !== undefined) {
    if (outside < start) visible.unshift(outside);
    else visible.push(outside);
  }
  const activePlace = active === undefined ? undefined : places.get(active);
  const tabStop =
    activePlace !== undefined && visible.includes(activePlace) ? activePlace : visible.at(-1);
  const leftPlace = leftAt === undefined ? undefined : places.get(leftAt);
  const arrived = leftPlace === undefined ? 0 : keys.length - 1 - leftPlace;
  const wanted = jumpTo !== undefined && places.has(jumpTo) ? jumpTo : undefined;

  const isHydrated = useHydrated();
  const dayOf = (place: number) => {
    const now = time && isHydrated && readTime(time(items[place]!));
    if (!now) return undefined;
    const previous = items[place - 1];
    return previous !== undefined && isSameDay(time(previous), now)
      ? undefined
      : formatDay(now, locale);
  };

  useLayoutEffect(() => {
    feed.show({
      view,
      keys,
      status,
      focusable: describe !== undefined,
      onStartReached,
      onJump,
    });
  });
  useLayoutEffect(() => feed.attach(viewport.current!, content.current!), [feed]);
  useLayoutEffect(() => feed.holdAfterChange(range), [feed, range]);
  useLayoutEffect(() => feed.jumpTo(wanted), [feed, wanted]);

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!describe || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const element = (event.target as Element).closest<HTMLElement>(`.${itemClass}`);
    if (!element) return;
    if (event.target !== element) {
      if (event.key === "Escape" && !isComposingKey(event.nativeEvent))
        element.focus({ preventScroll: true });
      return;
    }
    const place = places.get(element.dataset["key"]!)!;
    const next = { ArrowDown: place + 1, ArrowUp: place - 1, Home: 0, End: keys.length - 1 }[
      event.key
    ];
    if (next === undefined || keys[next] === undefined) return;
    const { top, bottom } = element.getBoundingClientRect();
    const edge = event.currentTarget.getBoundingClientRect();
    if (event.key === "ArrowDown" && bottom > edge.bottom + 1) return;
    if (event.key === "ArrowUp" && top < edge.top - 1) return;
    event.preventDefault();
    feed.focusItem(keys[next]);
  };

  return (
    <div
      className={classes("culmen-conversation culmen-message-feed", className)}
      data-scrolled-away={away ? "" : undefined}
    >
      {hasProblem && (
        <LoadProblem
          loading={isLoading}
          onRetry={onStartReached && feed.retry}
          onRetryGone={feed.leaveRetry}
        />
      )}
      <div
        {...rest}
        ref={attach}
        className="culmen-conversation__viewport"
        role="log"
        aria-live={describe ? "off" : undefined}
        aria-busy={isLoading ? "true" : undefined}
        tabIndex={describe ? -1 : 0}
        onFocus={(event) => {
          onFocus?.(event);
          if (!event.currentTarget.contains(event.target)) return;
          const key = keyOf(event.target);
          if (key !== undefined) setActive(key);
          setKept(key);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          const next = event.relatedTarget ?? document.activeElement;
          if (kept !== keyOf(next)) setKept(undefined);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          moveFocus(event);
        }}
      >
        <BeforeChange of={range} run={feed.rememberTop} />
        <div
          ref={content}
          className="culmen-conversation__content"
          style={
            before + after > 0
              ? ({
                  "--culmen-message-feed-before": `${before}px`,
                  "--culmen-message-feed-after": `${after}px`,
                } as CSSProperties)
              : undefined
          }
        >
          {visible.map((place) => {
            const item = items[place]!;
            const key = keys[place]!;
            return (
              <Item
                key={key}
                id={key}
                item={item}
                previous={items[place - 1]}
                observe={feed.observe}
                label={describe?.(item)}
                tabIndex={describe ? (place === tabStop ? 0 : -1) : undefined}
                isTarget={target === key}
                offset={place === outside ? messageOffset(sizes, view.gap, place) : undefined}
                divider={dayOf(place)}
                unread={unreadFrom === key ? t("messageFeed.unread") : undefined}
              >
                {children}
              </Item>
            );
          })}
        </div>
      </div>
      {isLoading && !hasProblem && (
        <div className="culmen-message-feed__loading">
          <Spinner size="sm" label={t("messageFeed.loading")} />
        </div>
      )}
      <ConnectionLine className="culmen-conversation__connection" connection={connection} />
      <IconButton
        className="culmen-conversation__jump"
        icon={arrowDownIcon}
        aria-label={
          arrived > 0
            ? t("messageFeed.newMessages", { count: arrived })
            : (jumpLabel ?? t("messageFeed.jump"))
        }
        variant="outline"
        size="sm"
        data-count={arrived > 0 ? arrived.toLocaleString(locale) : undefined}
        hidden={!away}
        onClick={() => {
          scrollToEnd(viewport.current!);
          const lastKey = keys.at(-1);
          if (describe && lastKey !== undefined) feed.focusItem(lastKey);
          else viewport.current!.focus({ preventScroll: true });
        }}
      />
      {describe && (
        <LiveRegion>{spoken.text && <span key={spoken.id}>{spoken.text}</span>}</LiveRegion>
      )}
    </div>
  );
}
