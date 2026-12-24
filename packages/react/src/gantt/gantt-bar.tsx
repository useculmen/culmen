"use client";

import type { CSSProperties } from "react";
import { Part } from "../part.tsx";
import type { GanttActions } from "./gantt-row.tsx";
import type { GanttHandle } from "./gantt-state.ts";

export interface GanttBarView {
  start: number;
  size: number;
  kind: "task" | "group" | "milestone";
  isDanger: boolean;
  isCritical: boolean;
  isChanged: boolean;
  isResizable: boolean;
  progress: number;
}

export interface GanttBarProps {
  handle: GanttHandle;
  actions: GanttActions;
  task: string;
  bar: GanttBarView;
}

export function GanttBar({ handle, actions, task, bar }: GanttBarProps) {
  return (
    <Part
      of={handle}
      slot="bar"
      keyed={{ value: task }}
      as="div"
      className="culmen-gantt__bar"
      style={{ "--start": bar.start, "--size": bar.size } as CSSProperties}
      data-kind={bar.kind}
      data-tone={bar.isDanger ? "danger" : undefined}
      data-critical={bar.isCritical ? "" : undefined}
      data-changed={bar.isChanged ? "" : undefined}
      onClick={(event) => actions.pressBar(task, event)}
    >
      {bar.progress > 0 && (
        <span
          className="culmen-gantt__progress"
          style={{ "--progress": bar.progress / 100 } as CSSProperties}
        />
      )}
      {bar.isResizable && (
        <>
          <span className="culmen-gantt__edge" data-span-edge="start" />
          <span className="culmen-gantt__edge" data-span-edge="end" />
        </>
      )}
    </Part>
  );
}
