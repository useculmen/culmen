"use client";

import { announce, safeUrl, unreadBadge } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  canceled,
  createNotificationSession,
  describeArrivals,
  describeTrigger,
  notificationCenterMessages,
  notificationGroups,
  notificationOffers,
  refusalText,
  splitArrivals,
  type LinkPressDetails,
  type NotificationItem,
  type NotificationSession,
  type Refusal,
} from "@culmen/core/engines/notifications";
import { notificationIcon, settingsIcon } from "@culmen/icons";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Heading } from "../heading/heading.tsx";
import type { HeadingLevel } from "../heading/types.ts";
import { useHint } from "../icon-button/hint.tsx";
import { Icon } from "../icon/icon.tsx";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Content, Root as Popover, Trigger } from "../popover/popover.tsx";
import type { PopoverRootProps } from "../popover/types.ts";
import { mergeRefs } from "../refs.ts";
import { useKept, useKeptCallback } from "../use-kept.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { Row } from "./row.tsx";
import type {
  NotificationCenterListProps,
  NotificationCenterProps,
  NotificationSourceProps,
} from "./types.ts";

const KeptRow = memo(Row);

type OpenChange = Parameters<NonNullable<PopoverRootProps["onOpenChange"]>>[1];

const highestBadge = 99;

function useSource(root: RefObject<HTMLElement | null>, props: NotificationSourceProps) {
  const { items: given, unread: total, status, label, operator, actionNoun } = props;
  const { t } = useMessages(notificationCenterMessages);
  const title = label ?? t("notificationCenter.title");
  const items: readonly NotificationItem[] = useKept(given);
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });
  const from = () => (root.current ? { from: root.current } : {});
  const sayRefusal = useKeptCallback((refusal: Refusal) => {
    if (root.current)
      announce(refusalText(refusal, t), {
        ...from(),
        priority: "now",
        level: "brief",
        topic: `culmen-notifications ${refusalText(refusal, t)}`,
      });
  });
  const [session] = useState(() => createNotificationSession(sayRefusal));
  const state = useSyncExternalStore(session.subscribe, session.read, session.read);
  const canMark = props.onReadChange !== undefined;

  const [setUnread] = useState(
    () => (id: string, isUnread: boolean, reason: "link-press" | "toggle-press", event?: Event) =>
      session.setUnread(id, isUnread, () => {
        const details = changeFrom(reason, event);
        const answer = latest.current.onReadChange?.(id, isUnread, details);
        return details.canceled ? canceled : answer;
      }),
  );

  const sayArrived = useEffectEvent((arrived: readonly NotificationItem[]) => {
    if (arrived.length === 0) return;
    announce(describeArrivals(arrived, t), {
      ...from(),
      priority: "whenever",
      level: "brief",
      topic: `culmen-notifications ${arrived.map(({ id }) => id).join(" ")}`,
    });
  });
  useEffect(() => sayArrived(session.follow(items, status)), [session, items, status]);

  useEffect(
    () =>
      operator?.offer(
        notificationOffers(
          title,
          session,
          () => {
            const now = latest.current;
            return {
              items: now.items,
              unread: now.unread,
              status: now.status,
              hasMore: now.hasMore,
              setUnread: (id, isUnread) => setUnread(id, isUnread, "toggle-press"),
            };
          },
          { noun: actionNoun, canMark },
        ),
      ),
    [operator, title, session, setUnread, actionNoun, canMark],
  );

  const act = useKeptCallback((id: string, action: string, { nativeEvent }: MouseEvent) =>
    session.act(id, action, () => {
      const details = changeFrom("action-press", nativeEvent);
      const answer = latest.current.onAction?.(id, action, details);
      return details.canceled ? canceled : answer;
    }),
  );
  const mark = useKeptCallback(
    (id: string, isUnread: boolean, { nativeEvent }: MouseEvent) =>
      void setUnread(id, isUnread, "toggle-press", nativeEvent),
  );

  const { shown, waiting } = splitArrivals(items, state.held);

  const readAll = async ({ nativeEvent }: MouseEvent) => {
    const newest = shown[0]?.id;
    if (newest === undefined) return;
    const outcome = await session.readAll(shown, () => {
      const details = changeFrom("read-all-press", nativeEvent);
      const answer = latest.current.onReadAll?.(newest, details);
      return details.canceled ? canceled : answer;
    });
    if (outcome === "saved" && root.current)
      announce(t("notificationCenter.allRead"), { ...from(), priority: "next", level: "quiet" });
  };

  return {
    session,
    title,
    items,
    shown,
    waiting,
    states: Object.fromEntries(session.itemStates(items, state)),
    unread: session.unread(items, total, state),
    refusal: state.readAll?.refusal,
    canMark,
    readAll,
    act,
    mark,
    setUnread,
  };
}

type Source = ReturnType<typeof useSource>;

const rowControls = "a[href], button";

const createRowFocus = () => {
  let panel: HTMLElement | undefined;
  let ids: readonly string[] = [];
  let focused = { id: "", index: 0, isBefore: false };
  const rowsNow = () => [
    ...(panel?.querySelectorAll<HTMLElement>(".culmen-notification-center__item") ?? []),
  ];
  return {
    follow: (next: readonly string[]) => {
      ids = next;
    },
    enter: ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
      panel = currentTarget;
      const index = rowsNow().findIndex((row) => row.contains(target));
      focused = { id: ids[index] ?? "", index, isBefore: false };
    },
    leaveLast: () => {
      focused = { id: ids.at(-1) ?? "", index: ids.length - 1, isBefore: true };
    },
    nearest: {
      get current(): HTMLElement | null {
        const all = rowsNow();
        const at = ids.indexOf(focused.id);
        const start = (at === -1 ? focused.index : at) + (focused.isBefore ? 1 : 0);
        const near = focused.id ? [...all.slice(start), ...all.slice(0, start).toReversed()] : [];
        const next = near.flatMap((row) => row.querySelector<HTMLElement>(rowControls) ?? [])[0];
        return (
          next ?? panel?.querySelector<HTMLElement>(".culmen-notification-center__name") ?? null
        );
      },
    },
  };
};

const focusFirst = (panel: HTMLElement) =>
  (
    panel
      .querySelector(".culmen-notification-center__item")
      ?.querySelector<HTMLElement>(rowControls) ??
    panel.querySelector<HTMLElement>(".culmen-notification-center__name")
  )?.focus();

const isNewTab = (event: MouseEvent) =>
  event.button === 1 || event.ctrlKey || event.metaKey || event.shiftKey;

const useHeld = (
  session: NotificationSession,
  items: readonly NotificationItem[],
  isOpen: boolean,
) => {
  const hold = useEffectEvent(() => session.hold(items));
  useLayoutEffect(() => {
    if (!isOpen) return;
    hold();
    return session.release;
  }, [session, isOpen]);
};

interface PanelProps extends Omit<ComponentPropsWithRef<"div">, "children" | "title"> {
  source: Source;
  settings: NotificationSourceProps;
  titleId: string;
  isOpen: boolean;
  onOpened?: (event: MouseEvent) => void;
}

function Panel({
  source,
  settings,
  titleId,
  isOpen,
  onOpened,
  className,
  ref,
  onFocus,
  onBlur,
  ...rest
}: PanelProps) {
  const { session, title, items, shown, waiting, unread, refusal, canMark } = source;
  const {
    status = "done",
    onRetry,
    hasMore = false,
    onLoadMore,
    onOpen,
    onReadAll,
    onAction,
    empty,
    timeZone = "UTC",
    headingLevel = 2,
  } = settings;
  const { t, locale } = useMessages(notificationCenterMessages);
  const prefix = useId();
  const panel = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(panel, ref), [ref]);
  const states = useKept(source.states);
  const groupLevel = Math.min(headingLevel + 1, 6) as HeadingLevel;
  const settingsHref = safeUrl(settings.settingsHref);
  const canReadAll =
    onReadAll !== undefined && unread > waiting.filter(({ id }) => states[id]!.isUnread).length;
  const hasEarlier = hasMore && onLoadMore !== undefined;
  const keys = JSON.stringify(shown.map(({ id }) => id));
  const [focus] = useState(createRowFocus);
  useLayoutEffect(() => focus.follow(JSON.parse(keys) as string[]), [focus, keys]);
  const { enter, leave } = useFocusReturn(
    panel,
    JSON.stringify([keys, states, canReadAll, hasEarlier]),
    focus.nearest,
  );
  useHeld(session, items, isOpen);

  const open = useKeptCallback((id: string, event: MouseEvent) => {
    const details = changeFrom("link-press", event.nativeEvent) as LinkPressDetails;
    onOpen?.(id, details);
    if (details.canceled) return event.preventDefault();
    if (canMark && states[id]?.isUnread)
      void source.setUnread(id, false, "link-press", event.nativeEvent);
    if (!isNewTab(event)) onOpened?.(event);
  });

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-notification-center", className)}
      onFocus={(event) => {
        onFocus?.(event);
        focus.enter(event);
        enter(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        leave();
      }}
    >
      <div className="culmen-notification-center__header">
        <Heading
          className="culmen-notification-center__name"
          id={titleId}
          level={headingLevel}
          size="sm"
          tabIndex={-1}
        >
          {title}
        </Heading>
        {canReadAll && (
          <Button
            className="culmen-notification-center__read-all"
            variant="ghost"
            size="sm"
            onClick={(event) => void source.readAll(event)}
          >
            {t("notificationCenter.readAll")}
          </Button>
        )}
        {settingsHref && (
          <a
            className="culmen-button culmen-icon-button culmen-notification-center__settings"
            data-variant="ghost"
            data-size="sm"
            href={settingsHref}
            title={t("notificationCenter.settings")}
            aria-label={t("notificationCenter.settings")}
          >
            <Icon icon={settingsIcon} size="sm" decorative />
          </a>
        )}
      </div>
      {refusal && <p className="culmen-notification-center__problem">{refusalText(refusal, t)}</p>}
      {waiting.length > 0 && (
        <Button
          className="culmen-notification-center__new"
          variant="outline"
          size="sm"
          onClick={() => {
            flushSync(() => session.hold(items));
            focusFirst(panel.current!);
          }}
        >
          {t("notificationCenter.showNew", { count: waiting.length })}
        </Button>
      )}
      <LoadState
        className="culmen-notification-center__body"
        label={title}
        status={status}
        empty={items.length === 0}
        onRetry={onRetry}
        headingLevel={groupLevel}
        emptyState={
          <p className="culmen-notification-center__empty">
            {empty ?? t("notificationCenter.empty")}
          </p>
        }
      >
        {notificationGroups(shown, { timeZone, locale }).map(({ key, label, dateTime, rows }) => {
          const id = `${prefix}-${key}`;
          return (
            <div key={key} className="culmen-notification-center__group">
              {label && (
                <Heading
                  className="culmen-notification-center__day"
                  id={id}
                  level={groupLevel}
                  size="sm"
                >
                  <time dateTime={dateTime}>{label}</time>
                </Heading>
              )}
              <ul
                className="culmen-notification-center__list"
                role="list"
                aria-labelledby={label ? id : undefined}
              >
                {rows.map((row) => (
                  <KeptRow
                    key={row.event.id}
                    item={row.event}
                    state={states[row.event.id]!}
                    clock={row.label}
                    dateTime={row.dateTime}
                    canMark={canMark}
                    canAct={onAction !== undefined}
                    onOpen={open}
                    onMark={source.mark}
                    onAct={source.act}
                  />
                ))}
              </ul>
            </div>
          );
        })}
        {hasEarlier && (
          <Button
            className="culmen-notification-center__load-more"
            variant="outline"
            size="sm"
            loading={status === "running"}
            onClick={() => {
              focus.leaveLast();
              onLoadMore();
            }}
          >
            {t("notificationCenter.earlier")}
          </Button>
        )}
      </LoadState>
    </div>
  );
}

export function List({
  items,
  unread,
  status,
  onRetry,
  hasMore,
  onLoadMore,
  onOpen,
  onReadChange,
  onReadAll,
  onAction,
  settingsHref,
  label,
  empty,
  timeZone,
  headingLevel,
  operator,
  actionNoun,
  ref,
  ...rest
}: NotificationCenterListProps) {
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const titleId = useId();
  const settings: NotificationSourceProps = {
    items,
    unread,
    status,
    onRetry,
    hasMore,
    onLoadMore,
    onOpen,
    onReadChange,
    onReadAll,
    onAction,
    settingsHref,
    label,
    empty,
    timeZone,
    headingLevel,
    operator,
    actionNoun,
  };
  const source = useSource(root, settings);
  return (
    <Panel {...rest} ref={attach} source={source} settings={settings} titleId={titleId} isOpen />
  );
}

export function Center({
  items,
  unread: total,
  status,
  onRetry,
  hasMore,
  onLoadMore,
  onOpen,
  onReadChange,
  onReadAll,
  onAction,
  settingsHref,
  label,
  empty,
  timeZone,
  headingLevel,
  operator,
  actionNoun,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ref,
  ...rest
}: NotificationCenterProps) {
  const { t, locale } = useMessages(notificationCenterMessages);
  const titleId = useId();
  const [own, setOwn] = useState(defaultOpen);
  const isOpen = open ?? own;
  const { anchor, tip } = useHint<HTMLButtonElement>(
    isOpen ? undefined : (label ?? t("notificationCenter.title")),
  );
  const attach = useMemo(() => mergeRefs<HTMLButtonElement>(anchor, ref), [anchor, ref]);
  const settings: NotificationSourceProps = {
    items,
    unread: total,
    status,
    onRetry,
    hasMore,
    onLoadMore,
    onOpen,
    onReadChange,
    onReadAll,
    onAction,
    settingsHref,
    label,
    empty,
    timeZone,
    headingLevel,
    operator,
    actionNoun,
  };
  const source = useSource(anchor, settings);
  const { title, unread } = source;
  const change = (next: boolean, details: OpenChange) => {
    onOpenChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  return (
    <Popover open={isOpen} onOpenChange={change}>
      <Trigger
        variant="ghost"
        size="sm"
        {...rest}
        ref={attach}
        className={classes("culmen-notification-center__trigger", className)}
      >
        <span className="culmen-button__label">
          <VisuallyHidden>{describeTrigger(title, unread, t)}</VisuallyHidden>
          <Icon icon={notificationIcon} size="sm" decorative />
          {unread > 0 && (
            <span className="culmen-notification-center__count" aria-hidden="true">
              {unreadBadge(unread, locale, highestBadge)}
            </span>
          )}
        </span>
      </Trigger>
      {tip}
      <Content
        className="culmen-notification-center__popover"
        align="end"
        aria-labelledby={titleId}
      >
        <Panel
          source={source}
          settings={settings}
          titleId={titleId}
          isOpen={isOpen}
          onOpened={({ nativeEvent }) =>
            change(false, changeFrom("close-press", nativeEvent) as OpenChange)
          }
        />
      </Content>
    </Popover>
  );
}
