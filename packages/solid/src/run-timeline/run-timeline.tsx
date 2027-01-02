import { createMemo, createSignal, For, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  agentStatusIcons,
  agentStatusMessages,
  elapsedTicks,
  endOfRunSpan,
  flatRunRows,
  formatElapsed,
  isTimelineBranch,
  keepRunRows,
  lengthOfRunRow,
  runTimelineMessages,
  runTimelineRange,
  startsRuns,
  timeInRunStatus,
  type ChangeDetails,
  type RunTimelineRow,
} from "@culmen/core";
import {
  Waterfall,
  WaterfallBar,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallDataItem,
} from "@ui-sdk/solid/waterfall";
import { attributed, changeFrom, givenProp } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface RunTimelineProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "class"
> {
  items: readonly RunTimelineRow[];
  class?: string;
  start?: number;
  end?: number;
  time?: number;
  defaultTime?: number;
  onTimeChange?: (time: number, details: ChangeDetails) => void;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

const hasSameItems = (
  a: readonly WaterfallDataItem[] = [],
  b: readonly WaterfallDataItem[] = [],
): boolean =>
  a.length === b.length &&
  a.every((item, index) => {
    const other = b[index]!;
    return (
      item.value === other.value &&
      item.label === other.label &&
      hasSameItems(item.children, other.children)
    );
  });

export function RunTimeline(props: RunTimelineProps) {
  const { t, locale } = useMessages(runTimelineMessages);
  const { t: status } = useMessages(agentStatusMessages);
  const rest = omit(
    props,
    "items",
    "class",
    "style",
    "start",
    "end",
    "time",
    "defaultTime",
    "onTimeChange",
    "value",
    "defaultValue",
    "onValueChange",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "aria-label",
    "aria-labelledby",
  );

  const range = createMemo(() =>
    runTimelineRange(props.items, { start: props.start, end: props.end }),
  );
  const start = createMemo(() => range().start);
  const end = createMemo(() => range().end);
  const duration = () => end() - start();
  const elapsed = (time: number, display?: "long") => formatElapsed(time, locale(), display);

  const branches = createMemo(() => flatRunRows(props.items).filter(isTimelineBranch));
  const opensFirst = untrack(() => props.defaultExpanded && new Set(props.defaultExpanded));
  const [opened, setOpened] = createSignal<ReadonlyMap<string, boolean>>(new Map());
  const expanded = createMemo(
    () =>
      props.expanded?.slice() ??
      branches()
        .filter((row) => opened().get(row.id) ?? opensFirst?.has(row.id) ?? startsRuns(row))
        .map(({ id }) => id),
    { equals: (a, b) => a.length === b.length && a.every((id, index) => id === b[index]) },
  );
  const rows = createMemo((shown: RunTimelineRow[] = []) => {
    const open = new Set(expanded());
    return keepRunRows(
      shown,
      flatRunRows(props.items, ({ id }) => open.has(id)),
    );
  });
  const expand = (next: string[], details: ChangeDetails) => {
    props.onExpandedChange?.(next, details);
    if (!details.canceled)
      setOpened(new Map(branches().map(({ id }) => [id, next.includes(id)] as const)));
  };

  const waterfallItem = (row: RunTimelineRow): WaterfallDataItem => ({
    value: row.id,
    label: row.title,
    start: 0,
    duration: 0,
    ...(isTimelineBranch(row) ? { children: row.children!.map(waterfallItem) } : {}),
  });
  const items = createMemo(() => props.items.map(waterfallItem), { equals: hasSameItems });

  const barLabel = (row: RunTimelineRow) => [
    t(row.start < start() ? "runTimeline.earlier" : "runTimeline.bar", {
      start: elapsed(row.start - start(), "long"),
      duration: elapsed(lengthOfRunRow(row, end), "long"),
    }),
    ...timeInRunStatus(row, end).map(([name, time]) =>
      t("runTimeline.part", {
        status: status(`agentStatus.${name}`),
        duration: elapsed(time, "long"),
      }),
    ),
  ];

  const [moved, setMoved] = createSignal<number | undefined>(untrack(() => props.defaultTime));
  const time = createMemo(() => {
    const given = props.time ?? moved();
    return given === undefined ? undefined : Math.min(end(), Math.max(start(), given));
  });
  const seek = (event: Event & { currentTarget: HTMLInputElement }) => {
    const input = event.currentTarget;
    const next = start() + input.valueAsNumber;
    const details = changeFrom("input-change", event);
    props.onTimeChange?.(next, details);
    if (!details.canceled) setMoved(next);
    if (details.canceled || props.time !== undefined) input.value = String(time()! - start());
  };

  const style = () =>
    typeof props.style === "string"
      ? `${props.style}; --culmen-run-timeline-duration: ${duration()}`
      : { ...(props.style || undefined), "--culmen-run-timeline-duration": duration() };

  const name = () =>
    props["aria-labelledby"]
      ? { "aria-labelledby": props["aria-labelledby"] }
      : { "aria-label": props["aria-label"] || t("runTimeline.label") };

  return (
    <div {...rest} class={["culmen-run-timeline", props.class]} style={style()}>
      <div class="culmen-run-timeline__header">
        <div class="culmen-run-timeline__axis" aria-hidden="true">
          <For each={elapsedTicks(duration())} keyed={(tick) => tick}>
            {(tick) => (
              <span
                class="culmen-run-timeline__tick"
                style={{ "--culmen-run-timeline-at": tick() }}
              >
                {elapsed(tick())}
              </span>
            )}
          </For>
        </div>
        <Show when={time() !== undefined}>
          <input
            class="culmen-run-timeline__seek"
            type="range"
            aria-label={t("runTimeline.moment")}
            aria-valuetext={t("runTimeline.elapsed", {
              elapsed: elapsed(time()! - start(), "long"),
            })}
            min={0}
            max={duration()}
            step="any"
            defaultValue={time()! - start()}
            value={time()! - start()}
            onInput={seek}
          />
        </Show>
      </div>
      <Waterfall
        class="culmen-run-timeline__rows"
        {...name()}
        items={items()}
        {...givenProp("value", props.value, props.defaultValue)}
        onValueChange={attributed((next: string | null, details) =>
          props.onValueChange?.(next, details),
        )}
        expanded={[...expanded()]}
        onExpandedChange={attributed(expand)}
      >
        <For each={rows()} keyed={(row) => row.id}>
          {(row) => {
            const label = createMemo(() => barLabel(row()).join(". "));
            return (
              <WaterfallRow class="culmen-run-timeline__row" value={row().id}>
                <WaterfallRowHeader class="culmen-run-timeline__name">
                  <Show when={isTimelineBranch(row())}>
                    <WaterfallIndicator class="culmen-run-timeline__indicator" />
                  </Show>
                  <Icon
                    class="culmen-run-timeline__icon"
                    icon={agentStatusIcons[row().status]}
                    size="sm"
                    decorative
                    data-status={row().status}
                  />
                  <span class="culmen-run-timeline__text">
                    <span class="culmen-run-timeline__title">{row().title}</span>
                    <Show when={row().agent}>
                      <span class="culmen-run-timeline__agent">{row().agent}</span>
                    </Show>
                  </span>
                  <span class="culmen-run-timeline__status">
                    {status(`agentStatus.${row().status}`)}
                  </span>
                  <span class="culmen-run-timeline__duration">
                    {elapsed(lengthOfRunRow(row(), end))}
                  </span>
                </WaterfallRowHeader>
                <WaterfallBar class="culmen-run-timeline__bar" aria-label={label()}>
                  <For each={row().spans} keyed={false}>
                    {(span) => (
                      <span
                        class="culmen-run-timeline__span"
                        data-status={span().status}
                        style={{
                          "--culmen-run-timeline-at": span().start - start(),
                          "--culmen-run-timeline-length": endOfRunSpan(span(), end) - span().start,
                        }}
                      />
                    )}
                  </For>
                </WaterfallBar>
              </WaterfallRow>
            );
          }}
        </For>
      </Waterfall>
      <Show when={time() !== undefined}>
        <div class="culmen-run-timeline__playhead" aria-hidden="true">
          <span
            class="culmen-run-timeline__line"
            style={{ "--culmen-run-timeline-at": time()! - start() }}
          />
        </div>
      </Show>
    </div>
  );
}
