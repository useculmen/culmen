"use client";

import { announce, changeHistoryMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  historyActions,
  historySections,
  isOldestFirst,
  restorableEntries,
  restoredText,
  restorePreview,
  settleRestore,
  type HistoryEntry,
} from "@culmen/core/engines/history";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Heading } from "../heading/heading.tsx";
import { useHydrated } from "../hydrated.ts";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useKept, useKeptCallback } from "../use-kept.ts";
import { Entry } from "./entry.tsx";
import type { RestoreDialogProps } from "./restore-dialog.tsx";
import type { ChangeHistoryProps } from "./types.ts";

const KeptEntry = memo(Entry);

const loadDialog = () => import("./restore-dialog.tsx");

const timeFormats = { day: "time", month: "date-time", none: "date-time" } as const;

const nobody: ReadonlySet<string> = new Set();

function DayText({ dateTime, text }: { dateTime: string | undefined; text: string }) {
  const isHydrated = useHydrated();
  return (
    <time key={String(isHydrated)} dateTime={dateTime} suppressHydrationWarning>
      {text}
    </time>
  );
}

const rowIn = (root: Element | null, id: string) =>
  [...(root?.querySelectorAll<HTMLElement>("[data-entry]") ?? [])].find(
    (row) => row.dataset["entry"] === id,
  );

export function ChangeHistory({
  entries: givenEntries,
  fields: givenFields,
  groupBy = "day",
  timeZone = "UTC",
  status = "done",
  hasMore = false,
  onLoadMore,
  expanded: givenExpanded,
  defaultExpanded = [],
  onExpandedChange,
  onRestore,
  operator,
  actionNoun,
  headingLevel = 3,
  label,
  className,
  onFocus,
  onBlur,
  ref,
  ...rest
}: ChangeHistoryProps) {
  const { t, locale } = useMessages(changeHistoryMessages);
  const entries: readonly HistoryEntry[] = useKept(givenEntries);
  const fields = useKept(givenFields);
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const [asked, setAsked] = useState("");
  const [isAsking, setAsking] = useState(false);
  const [shownPreview, setShownPreview] = useState(() => restorePreview([], ""));
  const [busy, setBusy] = useState<readonly string[]>([]);
  const [problems, setProblems] = useState<Readonly<Record<string, string | undefined>>>({});
  const [loaded, setLoaded] = useState<{ Dialog: ComponentType<RestoreDialogProps> }>();
  const prefix = useId();
  const isLoading = useRef(false);
  const working = useRef(new Set<string>());
  const root = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLElement>(null);
  const near = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);

  const expanded = givenExpanded ?? ownExpanded;
  const sections = historySections(entries, { groupBy, timeZone, locale });
  const restorable = onRestore ? restorableEntries(entries, fields) : nobody;
  const hasEarlier = hasMore && onLoadMore !== undefined;
  const isEarlierFirst = isOldestFirst(entries);
  const preview = isAsking ? restorePreview(entries, asked, fields) : shownPreview;

  useLayoutEffect(() => {
    const row = place.current?.isConnected ? place.current : null;
    if (row && document.activeElement === document.body) row.tabIndex = -1;
    near.current = row ?? root.current;
  });
  const focus = useFocusReturn(
    root,
    JSON.stringify([entries.map(({ id }) => id), [...restorable], hasEarlier]),
    near,
  );

  const read = useEffectEvent(() => ({ entries, fields, locale, timeZone }));
  useEffect(
    () => operator?.offer(historyActions(label, () => read(), actionNoun)),
    [operator, label, actionNoun],
  );

  const report = (id: string, problem: string | undefined) =>
    setProblems((all) => ({ ...all, [id]: problem }));

  const say = (text: string, priority: "now" | "next") =>
    announce(text, { from: root.current!, topic: root.current, priority, level: "quiet" });

  const fail = (id: string, reason = t("changeHistory.failed")) => {
    report(id, reason);
    say(reason, "now");
  };

  const stopAsking = () => {
    setShownPreview(preview);
    setAsking(false);
  };

  const failToLoad = useKeptCallback(() => {
    isLoading.current = false;
    if (!isAsking) return;
    stopAsking();
    fail(asked);
  });

  const load = useKeptCallback(() => {
    if (isLoading.current) return;
    isLoading.current = true;
    loadDialog().then(({ RestoreDialog: Dialog }) => setLoaded({ Dialog }), failToLoad);
  });

  const ask = useKeptCallback((id: string) => {
    load();
    setAsked(id);
    setAsking(true);
  });

  const restore = async (event: MouseEvent) => {
    const id = asked;
    if (!onRestore || !isAsking || working.current.has(id)) return;
    working.current.add(id);
    const details = changeFrom("restore-press", event.nativeEvent);
    flushSync(() => {
      stopAsking();
      setBusy((all) => [...all, id]);
      report(id, undefined);
    });
    const outcome = await settleRestore(() => onRestore(id, details));
    working.current.delete(id);
    setBusy((all) => all.filter((one) => one !== id));
    if (details.canceled || !root.current?.isConnected) return;
    if (outcome.status === "failed") fail(id, outcome.error);
    else say(t("changeHistory.restored"), "next");
  };

  const nextFocus = () => {
    const row = rowIn(root.current, asked);
    if (row) row.tabIndex = -1;
    return (
      row?.querySelector<HTMLElement>(".culmen-change-history__restore") ?? row ?? near.current
    );
  };

  const toggle = useKeptCallback((id: string, event: MouseEvent) => {
    const next = expanded.includes(id) ? expanded.filter((one) => one !== id) : [...expanded, id];
    const details = changeFrom("trigger-press", event.nativeEvent);
    onExpandedChange?.(next, details);
    if (!details.canceled) setOwnExpanded(next);
  });

  const earlier = hasEarlier && (
    <Button
      className="culmen-change-history__load-more"
      variant="outline"
      size="sm"
      loading={status === "running"}
      onClick={() => onLoadMore()}
    >
      {t("changeHistory.earlier")}
    </Button>
  );

  return (
    <LoadState
      {...rest}
      ref={attach}
      className={classes("culmen-change-history", className)}
      label={label}
      status={status}
      empty={entries.length === 0}
      headingLevel={headingLevel}
      emptyState={<p className="culmen-change-history__empty">{t("changeHistory.empty")}</p>}
      onFocus={(event) => {
        if (!event.target.closest(".culmen-alert-dialog")) {
          place.current = event.target.closest<HTMLElement>(".culmen-change-history__entry");
          focus.enter(event);
        }
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.leave();
        onBlur?.(event);
      }}
    >
      {isEarlierFirst && earlier}
      {sections.map(({ key, label: day, dateTime, rows }) => (
        <div key={key} className="culmen-change-history__group">
          {day && (
            <Heading
              className="culmen-change-history__heading"
              id={`${prefix}-${key}`}
              level={headingLevel}
              size="sm"
            >
              <DayText dateTime={dateTime} text={day} />
            </Heading>
          )}
          <ol
            className="culmen-change-history__entries"
            role="list"
            aria-labelledby={day ? `${prefix}-${key}` : undefined}
          >
            {rows.map(({ event: entry, label: time, dateTime: at }) => (
              <KeptEntry
                key={entry.id}
                entry={entry}
                label={time}
                dateTime={at}
                fields={fields}
                timeZone={timeZone}
                timeFormat={timeFormats[groupBy]}
                isOpen={expanded.includes(entry.id)}
                isAsked={isAsking && asked === entry.id}
                isBusy={busy.includes(entry.id)}
                canRestore={restorable.has(entry.id)}
                restored={restoredText(entries, entry, timeZone, locale, t)}
                problem={problems[entry.id]}
                onToggle={toggle}
                onRestore={ask}
                onApproach={load}
              />
            ))}
          </ol>
        </div>
      ))}
      {!isEarlierFirst && earlier}
      {loaded && (
        <loaded.Dialog
          open={isAsking}
          preview={preview}
          fields={fields}
          timeZone={timeZone}
          onClose={stopAsking}
          onRestore={(event) => void restore(event)}
          nextFocus={nextFocus}
        />
      )}
    </LoadState>
  );
}
