"use client";

import type { DaySpan, GanttColumn } from "@culmen/core/engines/time";
import { chevronRightIcon } from "@culmen/icons";
import { Fragment, memo, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "../icon/icon.tsx";
import { GanttBar, type GanttBarView } from "./gantt-bar.tsx";
import { sameProps, type GanttHandle } from "./gantt-state.ts";

export interface GanttActions {
  press: (event: KeyboardEvent<HTMLElement>, task: string, column: GanttColumn) => void;
  enter: (task: string, column: GanttColumn) => void;
  leaveTimeline: () => void;
  pressToggle: (task: string, event: MouseEvent) => void;
  pressName: (task: string, event: MouseEvent) => void;
  pressBar: (task: string, event: MouseEvent) => void;
  goTo: (task: string, from: string) => void;
}

export interface GanttRowProps {
  handle: GanttHandle;
  actions: GanttActions;
  id: string;
  index: number;
  depth: number;
  label: string;
  isParent: boolean;
  isClosed: boolean;
  isChanged: boolean;
  dates: string;
  brief: string;
  note: string;
  waits: readonly { id: string; label: string }[];
  active: GanttColumn | undefined;
  ghost: DaySpan | undefined;
  bar: GanttBarView | undefined;
}

const Bar = memo(GanttBar, sameProps);

export function GanttRow({
  handle,
  actions,
  id,
  index,
  depth,
  label,
  isParent,
  isClosed,
  isChanged,
  dates,
  brief,
  note,
  waits,
  active,
  ghost,
  bar,
}: GanttRowProps) {
  const cell = (column: GanttColumn) => ({
    className: "culmen-gantt__cell",
    "data-column": column,
    tabIndex: active === column ? 0 : -1,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => actions.press(event, id, column),
    onFocus: () => actions.enter(id, column),
  });
  return (
    <div
      className="culmen-gantt__row"
      role="row"
      data-task={id}
      aria-level={depth + 1}
      aria-expanded={isParent ? !isClosed : undefined}
      aria-rowindex={index + 2}
      data-changed={isChanged ? "" : undefined}
      style={{ "--row": index, "--depth": depth } as CSSProperties}
    >
      <div {...cell("task")} role="rowheader">
        {isParent && (
          <span
            className="culmen-gantt__toggle"
            aria-hidden="true"
            onClick={(event) => actions.pressToggle(id, event)}
          >
            <Icon icon={chevronRightIcon} size="sm" decorative />
          </span>
        )}
        <span className="culmen-gantt__name" onClick={(event) => actions.pressName(id, event)}>
          {label}
        </span>
      </div>
      <div {...cell("dates")} role="gridcell">
        {dates}
      </div>
      <div {...cell("waitsFor")} role="gridcell">
        {waits.map((task, at) => (
          <Fragment key={task.id}>
            {at > 0 && ", "}
            <span className="culmen-gantt__link" onClick={() => actions.goTo(task.id, id)}>
              {task.label}
            </span>
          </Fragment>
        ))}
      </div>
      <div {...cell("timeline")} role="gridcell" onBlur={actions.leaveTimeline}>
        <span className="culmen-gantt__brief">{brief}</span>
        <span className="culmen-gantt__note">{note}</span>
        {ghost && (
          <span
            className="culmen-gantt__ghost"
            aria-hidden="true"
            style={{ "--start": ghost.start, "--size": ghost.end - ghost.start } as CSSProperties}
          />
        )}
        {bar && <Bar handle={handle} actions={actions} task={id} bar={bar} />}
      </div>
    </div>
  );
}
