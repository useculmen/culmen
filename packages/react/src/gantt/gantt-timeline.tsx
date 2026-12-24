"use client";

import {
  daysInWindow,
  ganttDaySize,
  ganttLinks,
  ganttRowSize,
  type GanttTask,
  type WorkCalendar,
} from "@culmen/core/engines/time";
import { trackKey } from "@culmen/core/engines/time-primitive";
import { memo, type CSSProperties } from "react";
import { Part } from "../part.tsx";
import { FreeDays, LinkPath } from "./gantt-marks.tsx";
import {
  ganttLayer,
  ganttTrack,
  useGanttState,
  usePreview,
  useRange,
  type GanttChart,
  type GanttHandle,
  type GanttPlanView,
} from "./gantt-state.ts";

interface TimelineProps<T extends GanttTask> {
  chart: GanttChart;
  view: GanttPlanView<T>;
}

const Free = memo(FreeDays);
const Path = memo(LinkPath);

function Links<T extends GanttTask>({ chart, view }: TimelineProps<T>) {
  const { moves, shown, scale } = view;
  const preview = usePreview(chart, moves);
  const range = useRange(chart, view);
  const firstRow = useGanttState(chart, (state) => state.window.firstRow);
  const rowCount = useGanttState(chart, (state) => state.window.rowCount);
  const links = ganttLinks(
    moves.plan,
    preview?.plan ?? moves.plan,
    shown,
    { firstRow, rowCount },
    scale,
    range.start,
  );
  const width = (range.end - range.start) * ganttDaySize[scale] * 16;
  return (
    <svg className="culmen-gantt__links" viewBox={`0 0 ${width} ${shown.size * ganttRowSize * 16}`}>
      {[...links].map(([id, link]) => (
        <Path key={id} {...link} />
      ))}
    </svg>
  );
}

export function GanttTimeline<T extends GanttTask>({
  chart,
  view,
  handle,
  calendar,
}: TimelineProps<T> & { handle: GanttHandle; calendar: WorkCalendar | undefined }) {
  const { scale, today } = view;
  const range = useRange(chart, view);
  const days = useGanttState(chart, (state) => state.window.days);
  return (
    <Part
      of={handle}
      slot="track"
      keyed={{ value: trackKey(ganttLayer, ganttTrack) }}
      as="div"
      className="culmen-gantt__chart"
      aria-hidden="true"
    >
      {scale !== "month" && (
        <Free {...daysInWindow(range, days)} first={range.start} calendar={calendar} />
      )}
      <Links chart={chart} view={view} />
      {today !== undefined && today >= range.start && today < range.end && (
        <span
          className="culmen-gantt__now"
          style={{ "--start": today - range.start } as CSSProperties}
        />
      )}
    </Part>
  );
}
