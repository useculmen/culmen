"use client";

import {
  createChange,
  requestInboxMessages,
  requestKindIcons,
  rowInPlaceOf,
  type ChangeDetails,
  type RequestRow,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  memo,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { classes } from "../classes.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useKeptCallback } from "../use-kept.ts";
import type { RequestInboxChangeReason, RequestInboxProps } from "./types.ts";

const steps: Record<string, (index: number, last: number) => number> = {
  ArrowDown: (index, last) => Math.min(index + 1, last),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

interface RequestProps extends RequestRow {
  isOpen: boolean;
  isTabStop: boolean;
  onFocus: (id: string) => void;
  onPress: (id: string, event: MouseEvent) => void;
}

const Request = memo(function Request({
  id,
  title,
  kind,
  agent,
  description,
  note,
  blocks = 0,
  isOpen,
  isTabStop,
  onFocus,
  onPress,
}: RequestProps) {
  const { t } = useMessages(requestInboxMessages);
  return (
    <li className="culmen-request-inbox__item">
      <button
        className="culmen-request-inbox__row"
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        aria-current={isOpen ? "true" : undefined}
        onFocus={() => onFocus(id)}
        onClick={(event) => {
          if (!isOpen) onPress(id, event);
        }}
      >
        <Icon
          className="culmen-request-inbox__icon"
          icon={requestKindIcons[kind]}
          size="sm"
          decorative
        />
        <span className="culmen-request-inbox__content">
          <span className="culmen-request-inbox__title">{title}</span>
          {description && <span className="culmen-request-inbox__description">{description}</span>}
          <span className="culmen-request-inbox__meta">
            <span className="culmen-request-inbox__kind">{t(`requestInbox.${kind}`)}</span>
            {agent && <span className="culmen-request-inbox__agent">{agent}</span>}
            {note && <span className="culmen-request-inbox__note">{note}</span>}
          </span>
          {blocks > 0 && (
            <span className="culmen-request-inbox__blocks">
              {t("requestInbox.blocks", { count: blocks })}
            </span>
          )}
        </span>
      </button>
    </li>
  );
});

export function RequestInbox({
  items,
  value: givenValue,
  defaultValue = null,
  onValueChange,
  empty,
  connection,
  className,
  ...rest
}: RequestInboxProps) {
  const { t } = useMessages(requestInboxMessages);
  const [own, setOwn] = useState(defaultValue);
  const [focused, setFocused] = useState<string | null>();
  const [arrived, setArrived] = useState<{ turn: number; count: number; title: string }>();
  const list = useRef<HTMLUListElement>(null);
  const emptyText = useRef<HTMLParagraphElement>(null);

  const value = givenValue === undefined ? own : givenValue;
  const ids = items.map(({ id }) => id);
  const tabStop = [focused, value].find((id) => id != null && ids.includes(id)) ?? ids[0];
  const shown = useRef(ids);

  const rows = () => [...(list.current?.querySelectorAll("button") ?? [])];

  const open = (next: string | null, details: ChangeDetails<RequestInboxChangeReason>) => {
    onValueChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };

  const focusFirst = useEffectEvent(() => {
    setFocused(undefined);
    if (document.activeElement === document.body) rows()[ids.indexOf(tabStop!)]?.focus();
  });

  const focusNear = useEffectEvent((near: string | null, wasOpen: boolean) => {
    if (document.activeElement !== document.body) return;
    const all = rows();
    const opened = wasOpen && value !== null ? all[ids.indexOf(value)] : undefined;
    const next = near === null ? undefined : all[ids.indexOf(near)];
    (opened ?? next ?? emptyText.current)?.focus();
  });

  const follow = useEffectEvent((now: readonly RequestRow[]) => {
    const before = shown.current;
    shown.current = ids;
    const left = (id: string | null | undefined): id is string =>
      id != null && before.includes(id) && !ids.includes(id);
    const added = now.filter(({ id }) => !before.includes(id));
    if (added.length > 0)
      setArrived((last) => ({
        turn: (last?.turn ?? 0) + 1,
        count: added.length,
        title: added[0]!.title,
      }));
    else if (before.some(left)) setArrived(undefined);
    if (left(value)) open(rowInPlaceOf(value, before, ids), createChange("item-removed"));
    if (focused === null && ids.length > 0) return focusFirst;
    if (!left(focused)) return undefined;
    const near = rowInPlaceOf(focused, before, ids);
    const wasOpen = focused === value;
    return () => focusNear(near, wasOpen);
  });

  useLayoutEffect(() => {
    const moveFocus = follow(items);
    if (moveFocus) queueMicrotask(moveFocus);
  }, [items]);

  const move = (event: KeyboardEvent) => {
    const step = steps[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const all = rows();
    const index = all.findIndex((row) => row === event.target);
    if (index === -1) return;
    event.preventDefault();
    all[step(index, all.length - 1)]!.focus();
  };

  const focusRow = useKeptCallback((id: string) => setFocused(id));
  const press = useKeptCallback((id: string, event: MouseEvent) =>
    open(id, changeFrom("item-press", event.nativeEvent)),
  );

  return (
    <div
      aria-label={t("requestInbox.label")}
      {...rest}
      className={classes("culmen-request-inbox", className)}
      role="group"
    >
      {items.length > 0 ? (
        <ul
          className="culmen-request-inbox__list"
          ref={list}
          onKeyDown={move}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(undefined);
          }}
        >
          {items.map((item) => (
            <Request
              key={item.id}
              {...item}
              isOpen={value === item.id}
              isTabStop={tabStop === item.id}
              onFocus={focusRow}
              onPress={press}
            />
          ))}
        </ul>
      ) : (
        <p
          className="culmen-request-inbox__empty"
          tabIndex={-1}
          ref={emptyText}
          onFocus={() => setFocused(null)}
          onBlur={() => setFocused(undefined)}
        >
          {empty ?? t("requestInbox.empty")}
        </p>
      )}
      <ConnectionLine className="culmen-request-inbox__connection" connection={connection} />
      <LiveRegion
        politeness="assertive"
        level="quiet"
        topic={arrived?.count === 1 ? `request:${arrived.title}` : undefined}
      >
        {arrived && (
          <span key={arrived.turn}>
            {arrived.count === 1
              ? t("requestInbox.arrived", { title: arrived.title })
              : t("requestInbox.arrivedMany", { count: arrived.count })}
          </span>
        )}
      </LiveRegion>
    </div>
  );
}
