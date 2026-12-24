"use client";

import { ganttMessages } from "@culmen/core";
import { ganttTicks, type GanttScale, type Weekday } from "@culmen/core/engines/time";
import type { CSSProperties } from "react";
import { useMessages } from "../locale/locale.tsx";

export interface TickMarksProps {
  first: number;
  start: number;
  end: number;
  scale: GanttScale;
  weekStartsOn: Weekday;
}

export function TickMarks({ first, start, end, scale, weekStartsOn }: TickMarksProps) {
  const { locale } = useMessages(ganttMessages);
  const ticks = ganttTicks({ start, end }, scale, { locale, weekStartsOn });
  return (
    <span className="culmen-gantt__ticks" aria-hidden="true">
      {ticks.major.map((tick) => {
        const from = Math.max(tick.start, first);
        return (
          <span
            key={`major ${tick.key}`}
            className="culmen-gantt__tick"
            data-major=""
            style={{ "--start": from - first, "--size": tick.end - from } as CSSProperties}
          >
            <span className="culmen-gantt__period">{tick.label}</span>
          </span>
        );
      })}
      {ticks.minor.map((tick) => (
        <span
          key={tick.key}
          className="culmen-gantt__tick"
          style={
            { "--start": tick.start - first, "--size": tick.end - tick.start } as CSSProperties
          }
        >
          {tick.label}
        </span>
      ))}
    </span>
  );
}
