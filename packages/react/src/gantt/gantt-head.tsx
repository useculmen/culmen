"use client";

import { ganttMessages } from "@culmen/core";
import { daysInWindow, ganttColumns, type GanttTask } from "@culmen/core/engines/time";
import { memo } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useGanttState, useRange, type GanttChart, type GanttPlanView } from "./gantt-state.ts";
import { TickMarks } from "./gantt-ticks.tsx";

interface HeadProps<T extends GanttTask> {
  chart: GanttChart;
  view: GanttPlanView<T>;
}

const Marks = memo(TickMarks);

function Ticks<T extends GanttTask>({ chart, view }: HeadProps<T>) {
  const range = useRange(chart, view);
  const days = useGanttState(chart, (state) => state.window.days);
  return (
    <Marks
      {...daysInWindow(range, days)}
      first={range.start}
      scale={view.scale}
      weekStartsOn={view.weekStartsOn}
    />
  );
}

export function GanttHead<T extends GanttTask>({ chart, view }: HeadProps<T>) {
  const { t } = useMessages(ganttMessages);
  return (
    <div className="culmen-gantt__head" role="rowgroup">
      <div className="culmen-gantt__headings" role="row" aria-rowindex={1}>
        {ganttColumns.map((column) => {
          const isTimeline = column === "timeline";
          return (
            <div
              key={column}
              className="culmen-gantt__heading"
              role="columnheader"
              data-column={column}
            >
              <span className={isTimeline ? "culmen-gantt__note" : undefined}>
                {t(`gantt.${column}`)}
              </span>
              {isTimeline && <Ticks chart={chart} view={view} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
