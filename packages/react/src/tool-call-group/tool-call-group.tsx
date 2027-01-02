"use client";

import {
  announce,
  groupedToolCallMessages,
  keepEqual,
  summarizeToolCalls,
  toolCallIcons,
  type GroupedToolCall,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  memo,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { classes } from "../classes.ts";
import { GroupSpeaks } from "../group-speaks.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useKept, useKeptCallback, useKeptList } from "../use-kept.ts";
import type { ToolCallGroupProps } from "./types.ts";

const isInUse = (element: Element) =>
  element.contains(document.activeElement) || element.querySelector("details[open]") !== null;

function Call<T extends GroupedToolCall>({
  call,
  draw,
  folded,
  onFocused,
}: {
  call: T;
  draw: (call: T) => ReactNode;
  folded: boolean;
  onFocused: (id: string | undefined) => void;
}) {
  return (
    <div
      className="culmen-tool-call-group__call"
      hidden={folded}
      onFocus={() => onFocused(call.id)}
      onBlur={() => onFocused(undefined)}
    >
      {draw(call)}
    </div>
  );
}

const KeptCall = memo(Call) as typeof Call;

export function ToolCallGroup<T extends GroupedToolCall>({
  calls: given,
  duration,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ref,
  ...rest
}: ToolCallGroupProps<T>) {
  const { locale, t } = useMessages(groupedToolCallMessages);
  const [opened, setOpened] = useState(defaultOpen);
  const open = openProp ?? opened;
  const calls = useKeptList(given);
  const isGroup = calls.length > 1;
  const summary = useKept(summarizeToolCalls(calls, { duration, locale, t }));
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [kept, setKept] = useState<readonly string[]>([]);
  const focused = useRef<string>(undefined);
  const last = useRef<{ summary: typeof summary }>(undefined);
  const [progress] = useState({});
  const isAsked = (call: T) => !isGroup || call.status === "waiting";
  const setFocused = useKeptCallback((id: string | undefined) => {
    focused.current = id;
  });
  const keepInView = useEffectEvent((shownCalls: readonly T[], isOpen: boolean) => {
    const rows = root.current!.querySelectorAll(":scope > .culmen-tool-call-group__call");
    const isHeld = (id: string, row: Element) => focused.current === id || isInUse(row);
    const next = shownCalls
      .filter(
        (call, index) => isAsked(call) || (kept.includes(call.id) && isHeld(call.id, rows[index]!)),
      )
      .map(({ id }) => id);
    setKept(keepEqual(kept, isOpen ? [] : next));
    if (!root.current!.contains(document.activeElement)) focused.current = undefined;
  });
  useLayoutEffect(() => keepInView(calls, open), [calls, open]);
  useLayoutEffect(() => {
    const before = last.current?.summary;
    last.current = { summary };
    if (!before || !isGroup) return;
    const from = root.current!;
    const { problems, spoken } = summary;
    if (problems > before.problems)
      announce(spoken.problems, { from, topic: from, level: "brief" });
    if (spoken.progress !== "" && spoken.progress !== before.spoken.progress)
      announce(spoken.progress, { from, topic: progress, level: "full" });
  }, [summary, isGroup, progress]);
  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-tool-call-group", className)}
      data-status={summary.status}
    >
      {isGroup && (
        <button
          className="culmen-tool-call-group__line"
          type="button"
          aria-expanded={open}
          onKeyDown={ignoreHeldEnter}
          onClick={({ nativeEvent }) => {
            const details = changeFrom("trigger-press", nativeEvent);
            onOpenChange?.(!open, details);
            if (!details.canceled) setOpened(!open);
          }}
        >
          <Icon
            className="culmen-tool-call-group__icon"
            icon={toolCallIcons[summary.status]}
            size="sm"
            decorative
          />
          <span className="culmen-tool-call-group__label">{summary.label}</span>
          {summary.activity && (
            <span className="culmen-tool-call-group__activity">{summary.activity}</span>
          )}
          {summary.outcomes.map(({ status, label }) => (
            <span key={status} className="culmen-tool-call-group__outcome" data-status={status}>
              {label}
            </span>
          ))}
          {summary.status === "done" && (
            <span className="culmen-tool-call-group__done">{t("toolCall.done")}</span>
          )}
        </button>
      )}
      <GroupSpeaks value={isGroup}>
        {calls.map((call) => (
          <KeptCall
            key={call.id}
            call={call}
            draw={children}
            onFocused={setFocused}
            folded={!open && !isAsked(call) && !kept.includes(call.id)}
          />
        ))}
      </GroupSpeaks>
    </div>
  );
}
