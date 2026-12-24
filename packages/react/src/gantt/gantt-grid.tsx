"use client";

import { scrollByDays, type GanttTask } from "@culmen/core/engines/time";
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { useMovedSpan, useRange, type GanttChart, type GanttPlanView } from "./gantt-state.ts";

interface GridProps<T extends GanttTask> {
  chart: GanttChart;
  view: GanttPlanView<T>;
  viewport: RefObject<HTMLElement | null>;
  look: () => void;
  "aria-label": string | undefined;
  "aria-labelledby": string | undefined;
  "aria-describedby": string;
  children: ReactNode;
}

export function GanttGrid<T extends GanttTask>({
  chart: { store },
  chart,
  view,
  viewport,
  look,
  children,
  ...labels
}: GridProps<T>) {
  const { shown, scale } = view;
  const range = useRange(chart, view);
  const span = useMovedSpan(chart, view.moves);
  const last = useRef({ start: range.start, scale });
  useLayoutEffect(() => store.remember({ range, span }), [store, range, span]);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { start: range.start, scale };
    if (viewport.current && before.scale === scale && before.start !== range.start)
      scrollByDays(viewport.current, before.start - range.start, scale);
    look();
  }, [viewport, look, range.start, scale]);
  return (
    <div
      {...labels}
      className="culmen-gantt__grid"
      role="treegrid"
      aria-rowcount={shown.size + 1}
      style={
        {
          "--culmen-gantt-days": range.end - range.start,
          "--culmen-gantt-rows": shown.size,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
