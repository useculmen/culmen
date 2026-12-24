"use client";

import {
  createWorkDays,
  freeDays,
  type GanttLink,
  type WorkCalendar,
} from "@culmen/core/engines/time";
import type { CSSProperties } from "react";

export interface FreeDaysProps {
  first: number;
  start: number;
  end: number;
  calendar: WorkCalendar | undefined;
}

export function FreeDays({ first, start, end, calendar }: FreeDaysProps) {
  return freeDays({ start, end }, createWorkDays(calendar).works).map((span) => (
    <span
      key={span.start}
      className="culmen-gantt__free"
      style={{ "--start": span.start - first, "--size": span.end - span.start } as CSSProperties}
    />
  ));
}

export function LinkPath({ d, early }: GanttLink) {
  return <path className="culmen-gantt__path" d={d} data-tone={early ? "danger" : undefined} />;
}
