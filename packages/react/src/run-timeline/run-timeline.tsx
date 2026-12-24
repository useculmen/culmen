"use client";

import {
  agentStatusIcons,
  agentStatusMessages,
  attributeChange,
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
  type RunTimelineRow,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  Waterfall,
  WaterfallBar,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallDataItem,
} from "@ui-sdk/react/waterfall";
import {
  createContext,
  memo,
  use,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { sameProps, useKeptCallback } from "../use-kept.ts";
import { useMessages } from "../locale/locale.tsx";
import type { RunTimelineProps } from "./types.ts";

const waterfallItem = (row: RunTimelineRow): WaterfallDataItem => ({
  value: row.id,
  label: row.title,
  start: 0,
  duration: 0,
  ...(isTimelineBranch(row) ? { children: row.children!.map(waterfallItem) } : {}),
});

interface RowProps {
  row: RunTimelineRow;
  start: number;
  end: number;
}

function Row({ row, start, end }: RowProps) {
  const { t, locale } = useMessages(runTimelineMessages);
  const { t: status } = useMessages(agentStatusMessages);
  const ends = () => end;
  const elapsed = (time: number, display?: "long") => formatElapsed(time, locale, display);
  const barLabel = [
    t(row.start < start ? "runTimeline.earlier" : "runTimeline.bar", {
      start: elapsed(row.start - start, "long"),
      duration: elapsed(lengthOfRunRow(row, ends), "long"),
    }),
    ...timeInRunStatus(row, ends).map(([name, time]) =>
      t("runTimeline.part", {
        status: status(`agentStatus.${name}`),
        duration: elapsed(time, "long"),
      }),
    ),
  ].join(". ");
  return (
    <WaterfallRow className="culmen-run-timeline__row" value={row.id}>
      <WaterfallRowHeader className="culmen-run-timeline__name">
        {isTimelineBranch(row) && <WaterfallIndicator className="culmen-run-timeline__indicator" />}
        <Icon
          className="culmen-run-timeline__icon"
          icon={agentStatusIcons[row.status]}
          size="sm"
          decorative
          data-status={row.status}
        />
        <span className="culmen-run-timeline__text">
          <span className="culmen-run-timeline__title">{row.title}</span>
          {row.agent && <span className="culmen-run-timeline__agent">{row.agent}</span>}
        </span>
        <span className="culmen-run-timeline__status">{status(`agentStatus.${row.status}`)}</span>
        <span className="culmen-run-timeline__duration">{elapsed(lengthOfRunRow(row, ends))}</span>
      </WaterfallRowHeader>
      <WaterfallBar className="culmen-run-timeline__bar" aria-label={barLabel}>
        {row.spans.map((span, index) => (
          <span
            key={index}
            className="culmen-run-timeline__span"
            data-status={span.status}
            style={
              {
                "--culmen-run-timeline-at": span.start - start,
                "--culmen-run-timeline-length": endOfRunSpan(span, ends) - span.start,
              } as CSSProperties
            }
          />
        ))}
      </WaterfallBar>
    </WaterfallRow>
  );
}

const TimelineRow = memo(
  Row,
  (before, after) =>
    before.start === after.start &&
    before.end === after.end &&
    (before.row === after.row || keepRunRows([before.row], [after.row])[0] === before.row),
);

const Shown = createContext<{ rows: readonly RunTimelineRow[]; start: number; end: number }>({
  rows: [],
  start: 0,
  end: 0,
});

function TimelineRows() {
  const { rows, start, end } = use(Shown);
  return (
    <>
      {rows.map((row) => (
        <TimelineRow
          key={row.id}
          row={row}
          start={start}
          end={row.spans.some((span) => span.end === undefined) ? end : start}
        />
      ))}
    </>
  );
}

type Change<Name extends keyof ComponentProps<typeof Waterfall>> = NonNullable<
  ComponentProps<typeof Waterfall>[Name]
>;

const KeptWaterfall = memo(Waterfall, sameProps);

export function RunTimeline({
  items,
  start: givenStart,
  end: givenEnd,
  time: givenTime,
  defaultTime,
  onTimeChange,
  value,
  defaultValue,
  onValueChange,
  expanded: givenExpanded,
  defaultExpanded,
  onExpandedChange,
  className,
  style,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...rest
}: RunTimelineProps) {
  const { t, locale } = useMessages(runTimelineMessages);
  const { start, end } = runTimelineRange(items, { start: givenStart, end: givenEnd });
  const duration = end - start;
  const elapsed = (time: number, display?: "long") => formatElapsed(time, locale, display);

  const [opensFirst] = useState(() => defaultExpanded && new Set(defaultExpanded));
  const [opened, setOpened] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const entries = useMemo(() => items.map(waterfallItem), [items]);
  const branches = useMemo(() => flatRunRows(items).filter(isTimelineBranch), [items]);
  const expanded =
    givenExpanded ??
    branches
      .filter((row) => opened.get(row.id) ?? opensFirst?.has(row.id) ?? startsRuns(row))
      .map(({ id }) => id);
  const open = new Set(expanded);
  const rows = flatRunRows(items, ({ id }) => open.has(id));

  const [moved, setMoved] = useState(defaultTime);
  const wanted = givenTime ?? moved;
  const time = wanted === undefined ? undefined : Math.min(end, Math.max(start, wanted)) - start;

  const changeValue = useKeptCallback<Change<"onValueChange">>((next, details) =>
    onValueChange?.(next, attributeChange(details)),
  );
  const changeExpanded = useKeptCallback<Change<"onExpandedChange">>((next, given) => {
    const details = attributeChange(given);
    onExpandedChange?.(next, details);
    if (!details.canceled) setOpened(new Map(branches.map(({ id }) => [id, next.includes(id)])));
  });

  return (
    <div
      {...rest}
      className={classes("culmen-run-timeline", className)}
      style={{ ...style, "--culmen-run-timeline-duration": duration } as CSSProperties}
    >
      <div className="culmen-run-timeline__header">
        <div className="culmen-run-timeline__axis" aria-hidden="true">
          {elapsedTicks(duration).map((tick) => (
            <span
              key={tick}
              className="culmen-run-timeline__tick"
              style={{ "--culmen-run-timeline-at": tick } as CSSProperties}
            >
              {elapsed(tick)}
            </span>
          ))}
        </div>
        {time !== undefined && (
          <input
            className="culmen-run-timeline__seek"
            type="range"
            aria-label={t("runTimeline.moment")}
            aria-valuetext={t("runTimeline.elapsed", { elapsed: elapsed(time, "long") })}
            min={0}
            max={duration}
            step="any"
            value={time}
            onChange={(event) => {
              const next = start + event.currentTarget.valueAsNumber;
              const details = changeFrom("input-change", event.nativeEvent);
              onTimeChange?.(next, details);
              if (!details.canceled) setMoved(next);
            }}
          />
        )}
      </div>
      <Shown value={{ rows, start, end }}>
        <KeptWaterfall
          className="culmen-run-timeline__rows"
          {...(labelledBy
            ? { "aria-labelledby": labelledBy }
            : { "aria-label": label || t("runTimeline.label") })}
          items={entries}
          {...(value === undefined
            ? defaultValue === undefined
              ? {}
              : { defaultValue }
            : { value })}
          onValueChange={changeValue}
          expanded={[...expanded]}
          onExpandedChange={changeExpanded}
        >
          <TimelineRows />
        </KeptWaterfall>
      </Shown>
      {time !== undefined && (
        <div className="culmen-run-timeline__playhead" aria-hidden="true">
          <span
            className="culmen-run-timeline__line"
            style={{ "--culmen-run-timeline-at": time } as CSSProperties}
          />
        </div>
      )}
    </div>
  );
}
