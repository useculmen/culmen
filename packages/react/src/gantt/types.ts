import type { ChangeDetails } from "@culmen/core";
import type {
  GanttChangeDetails,
  GanttScale,
  GanttTask,
  Weekday,
  WorkCalendar,
} from "@culmen/core/engines/time";
import type { ComponentProps, ReactNode } from "react";

export type { GanttChangeDetails, GanttScale, GanttTask };

export interface GanttProps<T extends GanttTask> extends Omit<ComponentProps<"div">, "children"> {
  tasks?: readonly T[] | undefined;
  defaultTasks?: readonly T[] | undefined;
  onTasksChange?: ((tasks: T[], details: GanttChangeDetails) => void) | undefined;
  scale?: GanttScale | undefined;
  defaultScale?: GanttScale | undefined;
  onScaleChange?: ((scale: GanttScale, details: ChangeDetails) => void) | undefined;
  collapsed?: readonly string[] | undefined;
  defaultCollapsed?: readonly string[] | undefined;
  onCollapsedChange?: ((collapsed: string[], details: ChangeDetails) => void) | undefined;
  calendar?: WorkCalendar | undefined;
  weekStartsOn?: Weekday | undefined;
  now?: string | undefined;
  editable?: boolean | ((task: T) => boolean) | undefined;
  critical?: boolean | undefined;
  toolbar?: ReactNode;
  onTaskPress?: ((task: T, details: ChangeDetails) => void) | undefined;
  children?: ((task: T, popover: { close: () => void }) => ReactNode) | undefined;
}
