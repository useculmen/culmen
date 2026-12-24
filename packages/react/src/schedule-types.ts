import type { ChangeDetails } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  ScheduleView,
} from "@culmen/core/engines/time";
import type { ReactNode } from "react";

export interface ScheduleProps<T extends ScheduledEvent> {
  events?: readonly T[] | undefined;
  defaultEvents?: readonly T[] | undefined;
  onEventsChange?: ((events: T[], details: ScheduleChangeDetails) => void) | undefined;
  view?: ScheduleView | undefined;
  defaultView?: ScheduleView | undefined;
  onViewChange?: ((view: ScheduleView, details: ChangeDetails) => void) | undefined;
  date?: string | undefined;
  defaultDate?: string | undefined;
  onDateChange?: ((date: string, details: ChangeDetails) => void) | undefined;
  views?: readonly ScheduleView[] | undefined;
  timeZone?: string | undefined;
  now?: string | undefined;
  editable?: boolean | ((event: T) => boolean) | undefined;
  toolbar?: ReactNode;
  onEventPress?: ((event: T, details: ChangeDetails) => void) | undefined;
  children?: ((event: T, popover: { close: () => void }) => ReactNode) | undefined;
}
