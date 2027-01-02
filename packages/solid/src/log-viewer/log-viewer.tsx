import {
  announce,
  countNewLines,
  createLogReader,
  keepEqual,
  logColumns,
  logHasDays,
  logLineParts,
  logLineText,
  logViewerMessages,
  logWords,
  readTime,
  stepLogMatch,
  type ChangeDetails,
  type LogLine,
  type LogPart,
  type LogWords,
  type SpecProps,
} from "@culmen/core";
import {
  isFindKey,
  watchLogSelection,
  type LogSelection,
  isComposingKey,
} from "@culmen/core/controls";
import type { GridFilter } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/log-viewer";
import {
  arrowDownIcon,
  chevronDownIcon,
  chevronUpIcon,
  filterIcon,
  searchIcon,
} from "@culmen/icons";
import type { JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { callHandler, changeFrom } from "../change.ts";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { useMessages } from "../locale/locale.tsx";
import { isReactiveList } from "../reactive-list.ts";
import { createTimeZone } from "../time-zone.ts";
import { Toggle } from "../toggle/toggle.tsx";
import { VirtualRows, type RowsView } from "../virtual-list/virtual-list.tsx";

type LogViewerSpecProps = SpecProps<typeof spec>;

export interface LogViewerProps
  extends LogViewerSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, "aria-label" | "children"> {
  "aria-label": string;
  lines: readonly LogLine[];
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string, details: ChangeDetails) => void;
  filters?: readonly GridFilter[];
  defaultFilters?: readonly GridFilter[];
  onFiltersChange?: (filters: GridFilter[], details: ChangeDetails) => void;
  matchesOnly?: boolean;
  defaultMatchesOnly?: boolean;
  onMatchesOnlyChange?: (matchesOnly: boolean, details: ChangeDetails) => void;
  following?: boolean;
  defaultFollowing?: boolean;
  onFollowingChange?: (following: boolean, details: ChangeDetails) => void;
  timeZone?: string | undefined;
  actions?: JSX.Element;
  onStartReached?: () => void;
}

const estimatedLine = 24;

const lineKey = ({ id }: LogLine) => id;

const spokenLine = 200;

const Part = (props: { part: LogPart }) => {
  const text = () => (
    <Show when={props.part.marked} fallback={props.part.text}>
      <mark class="culmen-log-viewer__mark">{props.part.text}</mark>
    </Show>
  );
  return (
    <Show when={props.part.color || props.part.bold || props.part.dim} fallback={text()}>
      <span
        data-color={props.part.color}
        data-bold={props.part.bold ? "" : undefined}
        data-dim={props.part.dim ? "" : undefined}
      >
        {text()}
      </span>
    </Show>
  );
};

const Line = (props: { line: LogLine; words: LogWords; query: string; isCurrent: boolean }) => {
  const time = () => props.words.time(props.line.time);
  const parts = createMemo(() => logLineParts(props.line, props.query));
  return (
    <div
      class="culmen-log-viewer__line"
      data-level={props.line.level}
      data-current={props.isCurrent ? "" : undefined}
    >
      <Show when={time()}>
        <time class="culmen-log-viewer__time" datetime={readTime(props.line.time)?.toISOString()}>
          {time()}
        </time>{" "}
      </Show>
      <Show when={props.line.level}>
        <span class="culmen-log-viewer__level">{props.words.level(props.line.level)} </span>
      </Show>
      <Show when={props.line.source}>
        <span class="culmen-log-viewer__source" translate="no">
          {props.line.source}{" "}
        </span>
      </Show>
      <span class="culmen-log-viewer__text" translate="no">
        <For each={parts()} keyed={false}>
          {(part) => <Part part={part()} />}
        </For>
      </span>
    </div>
  );
};

const Jump = (props: { arrived: number; onPress: (event: MouseEvent) => void }) => {
  const { t, locale } = useMessages(logViewerMessages);
  const [atFocus, setAtFocus] = createSignal<number>();
  const named = () => atFocus() ?? props.arrived;
  return (
    <IconButton
      class="culmen-log-viewer__jump"
      icon={arrowDownIcon}
      aria-label={named() > 0 ? t("logViewer.newLines", { count: named() }) : t("logViewer.jump")}
      variant="outline"
      size="sm"
      data-count={props.arrived > 0 ? props.arrived.toLocaleString(locale()) : undefined}
      onFocus={() => setAtFocus(props.arrived)}
      onBlur={() => setAtFocus(undefined)}
      onClick={(event) => props.onPress(event)}
    />
  );
};

export function LogViewer(props: LogViewerProps) {
  const { t, locale } = useMessages(logViewerMessages);
  const merged = merge({ live: false } as const, props);
  const rest = omit(
    merged,
    "aria-label",
    "lines",
    "live",
    "query",
    "defaultQuery",
    "onQueryChange",
    "filters",
    "defaultFilters",
    "onFiltersChange",
    "matchesOnly",
    "defaultMatchesOnly",
    "onMatchesOnlyChange",
    "following",
    "defaultFollowing",
    "onFollowingChange",
    "timeZone",
    "actions",
    "onStartReached",
    "class",
    "onKeyDown",
  );
  const [ownQuery, setOwnQuery] = createSignal(untrack(() => props.defaultQuery ?? ""));
  const [ownFilters, setOwnFilters] = createSignal(untrack(() => props.defaultFilters ?? []));
  const [ownMatchesOnly, setOwnMatchesOnly] = createSignal(
    untrack(() => props.defaultMatchesOnly ?? false),
  );
  const [ownFollowing, setOwnFollowing] = createSignal(
    untrack(() => props.defaultFollowing ?? true),
  );
  const query = () => props.query ?? ownQuery();
  const filters = createMemo<readonly GridFilter[]>((last) =>
    keepEqual(last, props.filters ?? ownFilters()),
  );
  const matchesOnly = () => props.matchesOnly ?? ownMatchesOnly();
  const following = () => merged.live && (props.following ?? ownFollowing());

  const timeZone = createTimeZone(() => props.timeZone);
  const readLog = createLogReader();
  const reading = createMemo(() =>
    (isReactiveList(merged.lines) || isReactiveList(filters()) ? createLogReader() : readLog)(
      merged.lines,
      filters(),
      query(),
    ),
  );
  const filtered = createMemo(() => reading().filtered);
  const matches = createMemo(() => reading().matches);
  const isSearching = () => query().trim() !== "";
  const hasDays = createMemo(() =>
    logHasDays(reading(), { locale: locale(), timeZone: timeZone() }),
  );
  const words = createMemo(() =>
    logWords(t, { locale: locale(), timeZone: timeZone(), hasDays: hasDays() }),
  );
  const columns = createMemo<ReturnType<typeof logColumns>>((last) =>
    keepEqual(last, logColumns(reading(), words(), filters(), t)),
  );
  const shown = createMemo(() => (matchesOnly() && isSearching() ? matches() : filtered()));

  const [held, setHeld] = createSignal<readonly string[]>([]);
  const [currentId, setCurrentId] = createSignal<string>();
  const [leftAt, setLeftAt] = createSignal<string | null>();
  let root!: HTMLDivElement;
  let view!: RowsView;
  const list = () => root.querySelector<HTMLElement>(".culmen-log-viewer__lines")!;

  const follow = (next: boolean, reason: string, event?: Event) => {
    if (!merged.live || next === untrack(following)) return;
    const details = changeFrom(reason, event);
    props.onFollowingChange?.(next, details);
    if (!details.canceled) setOwnFollowing(next);
  };
  createEffect(following, (isFollowing) => {
    setLeftAt(isFollowing ? undefined : untrack(() => merged.lines.at(-1)?.id ?? null));
  });
  const arrived = createMemo(() => countNewLines(merged.lines, shown(), leftAt()));

  const at = createMemo(() => {
    const id = currentId();
    return id === undefined ? 0 : matches().findIndex((line) => line.id === id) + 1;
  });
  const foundText = () =>
    matches().length === 0
      ? t("logViewer.noMatch")
      : at() > 0
        ? t("logViewer.match", { at: at(), count: matches().length })
        : t("logViewer.matches", { count: matches().length });
  const countText = () =>
    shown().length === merged.lines.length
      ? t("logViewer.lines", { count: merged.lines.length })
      : t("logViewer.linesOf", { shown: shown().length, count: merged.lines.length });
  const say = (text: string) => announce(text, { topic: root, from: root, level: "quiet" });
  createEffect(
    () => `${matchesOnly()} ${query()} ${JSON.stringify(filters())}`,
    () => untrack(() => say(isSearching() ? foundText() : countText())),
    { defer: true },
  );

  const goToMatch = (step: 1 | -1) => {
    const isCurrent = at() > 0;
    const line = stepLogMatch(shown(), matches(), {
      from: isCurrent ? currentId() : view.topKey(),
      isCurrent,
      step,
    });
    if (!line) return;
    setCurrentId(line.id);
    view.scrollTo(line.id);
    flush();
    say(`${foundText()}. ${logLineText(line, words()).slice(0, spokenLine)}`);
  };

  let selection: LogSelection | undefined;
  onSettled(() => {
    selection = watchLogSelection(list(), {
      lines: () => shown(),
      textAt: (index) => logLineText(shown()[index]!, words()),
      onHold: (keys) => {
        setHeld(keys);
        flush();
      },
      onSelect: (event) => follow(false, "select", event),
    });
    return selection.dispose;
  });
  createEffect(
    () => (held().length > 0 ? shown().map(({ id }) => ({ id })) : undefined),
    (left) => left && selection?.linesChanged(left),
  );

  return (
    <div
      {...rest}
      ref={root}
      class={["culmen-log-viewer", merged.class]}
      data-live={merged.live ? "" : undefined}
      onKeyDown={(event) => {
        callHandler(merged.onKeyDown, event);
        const input = root.querySelector<HTMLInputElement>(".culmen-log-viewer__search input")!;
        if (event.defaultPrevented || event.target === input || !isFindKey(event)) return;
        event.preventDefault();
        input.focus();
        input.select();
      }}
    >
      <div class="culmen-log-viewer__header">
        <div class="culmen-log-viewer__search" role="search">
          <InputGroup
            label={<span class="culmen-visually-hidden">{t("logViewer.search")}</span>}
            placeholder={t("logViewer.search")}
            type="search"
            enterkeyhint="search"
            size="sm"
            start={<Icon icon={searchIcon} size="sm" decorative />}
            end={
              <Show when={isSearching()}>
                <span class="culmen-log-viewer__found" aria-hidden="true">
                  {foundText()}
                </span>
              </Show>
            }
            value={query()}
            onValueChange={(next, details) => {
              props.onQueryChange?.(next, details);
              if (details.canceled) return;
              setOwnQuery(next);
              setCurrentId(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || isComposingKey(event)) return;
              event.preventDefault();
              goToMatch(event.shiftKey ? -1 : 1);
            }}
          />
          <IconButton
            icon={chevronUpIcon}
            variant="ghost"
            size="sm"
            aria-label={t("logViewer.previous")}
            disabled={matches().length === 0}
            onClick={() => goToMatch(-1)}
          />
          <IconButton
            icon={chevronDownIcon}
            variant="ghost"
            size="sm"
            aria-label={t("logViewer.next")}
            disabled={matches().length === 0}
            onClick={() => goToMatch(1)}
          />
          <Toggle
            size="sm"
            aria-label={t("logViewer.matchesOnly")}
            title={t("logViewer.matchesOnly")}
            pressed={matchesOnly()}
            onPressedChange={(next, details) => {
              props.onMatchesOnlyChange?.(next, details);
              if (!details.canceled) setOwnMatchesOnly(next);
            }}
          >
            <Icon icon={filterIcon} size="sm" decorative />
          </Toggle>
        </div>
        <Show when={columns().fields.length > 0}>
          <FilterBar
            class="culmen-log-viewer__filters"
            aria-label={t("logViewer.filters")}
            fields={columns().fields}
            filters={filters()}
            onFiltersChange={(next, details) => {
              props.onFiltersChange?.(next, details);
              if (!details.canceled) setOwnFilters(next);
            }}
          />
        </Show>
        <span class="culmen-log-viewer__count">{countText()}</span>
        {merged.actions}
        <Show when={merged.live}>
          <Toggle
            class="culmen-log-viewer__follow"
            variant="outline"
            size="sm"
            pressed={following()}
            onPressedChange={(next, details) => follow(next, "trigger-press", details.event)}
          >
            {t("logViewer.follow")}
          </Toggle>
        </Show>
      </div>
      <div class="culmen-log-viewer__body" style={columns().sizes}>
        <VirtualRows
          class="culmen-log-viewer__lines"
          aria-label={merged["aria-label"]}
          items={shown()}
          itemKey={lineKey}
          estimateSize={estimatedLine}
          onStartReached={() => props.onStartReached?.()}
          held={held()}
          following={following()}
          onFollowingChange={(next) => follow(next, "scroll")}
          view={(rows) => {
            view = rows;
          }}
        >
          {(line) => (
            <Line
              line={line()}
              words={words()}
              query={query()}
              isCurrent={isSearching() && line().id === currentId()}
            />
          )}
        </VirtualRows>
        <Show when={shown().length === 0}>
          <p class="culmen-log-viewer__empty">
            {t(merged.lines.length === 0 ? "logViewer.empty" : "logViewer.nothingLeft")}
          </p>
        </Show>
        <Show when={merged.live && !following()}>
          <Jump
            arrived={arrived()}
            onPress={(event) => {
              follow(true, "jump-press", event);
              list().focus({ preventScroll: true });
            }}
          />
        </Show>
      </div>
    </div>
  );
}
