"use client";

import {
  announce,
  countNewLines,
  createLogReader,
  logColumns,
  logHasDays,
  logLineParts,
  logLineText,
  logViewerMessages,
  logWords,
  readTime,
  stepLogMatch,
  type LogLevel,
  type LogLine,
  type LogPart,
  type LogWords,
} from "@culmen/core";
import {
  changeFrom,
  isFindKey,
  watchLogSelection,
  type LogSelection,
  isComposingKey,
} from "@culmen/core/controls";
import type { GridFilter } from "@culmen/core/filter";
import {
  arrowDownIcon,
  chevronDownIcon,
  chevronUpIcon,
  filterIcon,
  searchIcon,
} from "@culmen/icons";
import {
  memo,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { useHydrated } from "../hydrated.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { Toggle } from "../toggle/toggle.tsx";
import { useKept, useKeptCallback } from "../use-kept.ts";
import { VirtualRows, type RowsView } from "../virtual-list/virtual-list.tsx";
import type { LogViewerProps } from "./types.ts";

const estimatedLine = 24;

const spokenLine = 200;

const noFilters: readonly GridFilter[] = [];

const KeptFilterBar = memo(FilterBar);

const keyOf = ({ id }: LogLine) => id;

const Part = memo(function Part({ text, color, bold, dim, marked }: LogPart) {
  const words = marked ? <mark className="culmen-log-viewer__mark">{text}</mark> : text;
  if (!color && !bold && !dim) return <>{words}</>;
  return (
    <span data-color={color} data-bold={bold ? "" : undefined} data-dim={dim ? "" : undefined}>
      {words}
    </span>
  );
});

interface LineProps {
  text: string;
  level: LogLevel | undefined;
  levelText: string;
  time: string;
  dateTime: string | undefined;
  source: string | undefined;
  query: string;
  isCurrent: boolean;
}

const Line = memo(function Line({
  text,
  level,
  levelText,
  time,
  dateTime,
  source,
  query,
  isCurrent,
}: LineProps) {
  return (
    <div
      className="culmen-log-viewer__line"
      data-level={level}
      data-current={isCurrent ? "" : undefined}
    >
      {time && (
        <>
          <time className="culmen-log-viewer__time" dateTime={dateTime}>
            {time}
          </time>{" "}
        </>
      )}
      {level && (
        <>
          <span className="culmen-log-viewer__level">{levelText} </span>
        </>
      )}
      {source && (
        <>
          <span className="culmen-log-viewer__source" translate="no">
            {source}{" "}
          </span>
        </>
      )}
      <span className="culmen-log-viewer__text" translate="no">
        {logLineParts({ id: "", text }, query).map((part, index) => (
          <Part key={index} {...part} />
        ))}
      </span>
    </div>
  );
});

const drawLine = (line: LogLine, words: LogWords, query: string, isCurrent: boolean) => (
  <Line
    text={line.text}
    level={line.level}
    levelText={words.level(line.level)}
    time={words.time(line.time)}
    dateTime={readTime(line.time)?.toISOString()}
    source={line.source}
    query={query}
    isCurrent={isCurrent}
  />
);

const Jump = ({
  lines,
  shown,
  leftAt,
  onPress,
}: {
  lines: readonly LogLine[];
  shown: readonly LogLine[];
  leftAt: string | null | undefined;
  onPress: (event: Event) => void;
}) => {
  const { t, locale } = useMessages(logViewerMessages);
  const arrived = countNewLines(lines, shown, leftAt);
  const [atFocus, setAtFocus] = useState<number>();
  const named = atFocus ?? arrived;
  return (
    <IconButton
      className="culmen-log-viewer__jump"
      icon={arrowDownIcon}
      aria-label={named > 0 ? t("logViewer.newLines", { count: named }) : t("logViewer.jump")}
      onFocus={() => setAtFocus(arrived)}
      onBlur={() => setAtFocus(undefined)}
      variant="outline"
      size="sm"
      data-count={arrived > 0 ? arrived.toLocaleString(locale) : undefined}
      onClick={({ nativeEvent }) => onPress(nativeEvent)}
    />
  );
};

export function LogViewer({
  "aria-label": label,
  lines,
  live = false,
  query: givenQuery,
  defaultQuery = "",
  onQueryChange,
  filters: givenFilters,
  defaultFilters = noFilters,
  onFiltersChange,
  matchesOnly: givenMatchesOnly,
  defaultMatchesOnly = false,
  onMatchesOnlyChange,
  following: givenFollowing,
  defaultFollowing = true,
  onFollowingChange,
  timeZone,
  actions,
  onStartReached,
  className,
  onKeyDown,
  ref,
  ...rest
}: LogViewerProps) {
  const { t, locale } = useMessages(logViewerMessages);
  const isHydrated = useHydrated();
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownFilters, setOwnFilters] = useState(defaultFilters);
  const [ownMatchesOnly, setOwnMatchesOnly] = useState(defaultMatchesOnly);
  const [ownFollowing, setOwnFollowing] = useState(defaultFollowing);
  const query = givenQuery ?? ownQuery;
  const filters = useKept(givenFilters ?? ownFilters);
  const matchesOnly = givenMatchesOnly ?? ownMatchesOnly;
  const following = live && (givenFollowing ?? ownFollowing);

  const lastId = lines.at(-1)?.id ?? null;
  const [leftAt, setLeftAt] = useState(following ? undefined : lastId);
  const [wasFollowing, setWasFollowing] = useState(following);
  if (wasFollowing !== following) {
    setWasFollowing(following);
    setLeftAt(following ? undefined : lastId);
  }

  const [readLog] = useState(createLogReader);
  const reading = useMemo(() => readLog(lines, filters, query), [readLog, lines, filters, query]);
  const { filtered, matches } = reading;
  const isSearching = query.trim() !== "";
  const lineTimeZone = timeZone ?? (isHydrated ? undefined : "UTC");
  const hasDays = logHasDays(reading, { locale, timeZone: lineTimeZone });
  const words = logWords(t, { locale, timeZone: lineTimeZone, hasDays });
  const { fields, sizes } = useKept(logColumns(reading, words, filters, t));
  const shown = matchesOnly && isSearching ? matches : filtered;

  const [held, setHeld] = useState<readonly string[]>([]);
  const [currentId, setCurrentId] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<RowsView>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [root, ref]);
  const list = () => root.current!.querySelector<HTMLElement>(".culmen-log-viewer__lines")!;

  const follow = (next: boolean, reason: string, event?: Event) => {
    if (!live || next === following) return;
    const details = changeFrom(reason, event);
    onFollowingChange?.(next, details);
    if (!details.canceled) setOwnFollowing(next);
  };

  const foundText = (id: string | undefined) => {
    const at = id === undefined ? 0 : matches.findIndex((line) => line.id === id) + 1;
    if (matches.length === 0) return t("logViewer.noMatch");
    return at > 0
      ? t("logViewer.match", { at, count: matches.length })
      : t("logViewer.matches", { count: matches.length });
  };
  const countText =
    shown.length === lines.length
      ? t("logViewer.lines", { count: lines.length })
      : t("logViewer.linesOf", { shown: shown.length, count: lines.length });

  const say = (text: string) =>
    announce(text, { topic: root.current, from: root.current!, level: "quiet" });
  const asked = `${matchesOnly} ${query} ${JSON.stringify(filters)}`;
  const said = useRef(asked);
  const sayFound = useEffectEvent(() => say(isSearching ? foundText(currentId) : countText));
  useEffect(() => {
    if (said.current === asked) return;
    said.current = asked;
    sayFound();
  }, [asked]);

  const goToMatch = (step: 1 | -1) => {
    const isCurrent = matches.some(({ id }) => id === currentId);
    const from = isCurrent ? currentId : view.current!.topKey();
    const line = stepLogMatch(shown, matches, { from, isCurrent, step });
    if (!line) return;
    setCurrentId(line.id);
    view.current!.scrollTo(line.id);
    say(`${foundText(line.id)}. ${logLineText(line, words).slice(0, spokenLine)}`);
  };

  const selection = useRef<LogSelection>(null);
  const shownLines = useEffectEvent(() => shown);
  const textAt = useEffectEvent((index: number) => logLineText(shown[index]!, words));
  const onSelect = useEffectEvent((event: Event) => follow(false, "select", event));
  useLayoutEffect(() => {
    const lineList = root.current!.querySelector<HTMLElement>(".culmen-log-viewer__lines")!;
    const watched = watchLogSelection(lineList, {
      lines: () => shownLines(),
      textAt: (index) => textAt(index),
      onHold: (keys) => flushSync(() => setHeld(keys)),
      onSelect: (event) => onSelect(event),
    });
    selection.current = watched;
    return watched.dispose;
  }, [root]);
  useLayoutEffect(() => selection.current!.linesChanged(shown), [shown]);

  const changeFilters = useKeptCallback<NonNullable<typeof onFiltersChange>>((next, details) => {
    onFiltersChange?.(next, details);
    if (!details.canceled) setOwnFilters(next);
  });
  const reachStart = useKeptCallback(() => onStartReached?.());

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-log-viewer", className)}
      data-live={live ? "" : undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const input = root.current!.querySelector<HTMLInputElement>(
          ".culmen-log-viewer__search input",
        )!;
        if (event.defaultPrevented || event.target === input) return;
        if (!isFindKey(event.nativeEvent)) return;
        event.preventDefault();
        input.focus();
        input.select();
      }}
    >
      <div className="culmen-log-viewer__header">
        <div className="culmen-log-viewer__search" role="search">
          <InputGroup
            label={<span className="culmen-visually-hidden">{t("logViewer.search")}</span>}
            placeholder={t("logViewer.search")}
            type="search"
            enterKeyHint="search"
            size="sm"
            start={<Icon icon={searchIcon} size="sm" decorative />}
            end={
              isSearching && (
                <span className="culmen-log-viewer__found" aria-hidden="true">
                  {foundText(currentId)}
                </span>
              )
            }
            value={query}
            onValueChange={(next, details) => {
              onQueryChange?.(next, details);
              if (details.canceled) return;
              setOwnQuery(next);
              setCurrentId(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || isComposingKey(event.nativeEvent)) return;
              event.preventDefault();
              goToMatch(event.shiftKey ? -1 : 1);
            }}
          />
          <IconButton
            icon={chevronUpIcon}
            variant="ghost"
            size="sm"
            aria-label={t("logViewer.previous")}
            disabled={matches.length === 0}
            onClick={() => goToMatch(-1)}
          />
          <IconButton
            icon={chevronDownIcon}
            variant="ghost"
            size="sm"
            aria-label={t("logViewer.next")}
            disabled={matches.length === 0}
            onClick={() => goToMatch(1)}
          />
          <Toggle
            size="sm"
            aria-label={t("logViewer.matchesOnly")}
            title={t("logViewer.matchesOnly")}
            pressed={matchesOnly}
            onPressedChange={(next, details) => {
              onMatchesOnlyChange?.(next, details);
              if (!details.canceled) setOwnMatchesOnly(next);
            }}
          >
            <Icon icon={filterIcon} size="sm" decorative />
          </Toggle>
        </div>
        {fields.length > 0 && (
          <KeptFilterBar
            className="culmen-log-viewer__filters"
            aria-label={t("logViewer.filters")}
            fields={fields}
            filters={filters}
            onFiltersChange={changeFilters}
          />
        )}
        <span className="culmen-log-viewer__count">{countText}</span>
        {present(actions) && actions}
        {live && (
          <Toggle
            className="culmen-log-viewer__follow"
            variant="outline"
            size="sm"
            pressed={following}
            onPressedChange={(next, details) => follow(next, "trigger-press", details.event)}
          >
            {t("logViewer.follow")}
          </Toggle>
        )}
      </div>
      <div className="culmen-log-viewer__body" style={sizes as CSSProperties}>
        <VirtualRows
          className="culmen-log-viewer__lines"
          aria-label={label}
          items={shown}
          itemKey={keyOf}
          estimateSize={estimatedLine}
          onStartReached={reachStart}
          held={held}
          following={following}
          onFollowingChange={(next) => follow(next, "scroll")}
          view={view}
        >
          {(line) => drawLine(line, words, query, isSearching && line.id === currentId)}
        </VirtualRows>
        {shown.length === 0 && (
          <p className="culmen-log-viewer__empty">
            {t(lines.length === 0 ? "logViewer.empty" : "logViewer.nothingLeft")}
          </p>
        )}
        {live && !following && (
          <Jump
            lines={lines}
            shown={shown}
            leftAt={leftAt}
            onPress={(event) => {
              follow(true, "jump-press", event);
              list().focus({ preventScroll: true });
            }}
          />
        )}
      </div>
    </div>
  );
}
