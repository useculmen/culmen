import type { ChangeDetails } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  SchedulerView,
  ScheduleView,
} from "@culmen/core/engines/time";
import type { ReactNode } from "react";

export interface ScheduleProps<T extends ScheduledEvent, V extends SchedulerView = ScheduleView> {
  events?: readonly T[] | undefined;
  defaultEvents?: readonly T[] | undefined;
  onEventsChange?: ((events: T[], details: ScheduleChangeDetails) => void) | undefined;
  view?: V | undefined;
  defaultView?: V | undefined;
  onViewChange?: ((view: V, details: ChangeDetails) => void) | undefined;
  date?: string | undefined;
  defaultDate?: string | undefined;
  onDateChange?: ((date: string, details: ChangeDetails) => void) | undefined;
  views?: readonly V[] | undefined;
  timeZone?: string | undefined;
  now?: string | undefined;
  editable?: boolean | ((event: T) => boolean) | undefined;
  repeatable?: boolean | undefined;
  toolbar?: ReactNode;
  onEventPress?: ((event: T, details: ChangeDetails) => void) | undefined;
  children?: ((event: T, popover: { close: () => void }) => ReactNode) | undefined;
}
