import type { ChangeDetails } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  SchedulerView,
  ScheduleView,
  Weekday,
} from "@culmen/core/engines/time";
import type { ScheduleSlot } from "@culmen/core/engines/time-primitive";
import type { ComponentProps } from "react";
import type { ScheduleProps } from "../schedule-types.ts";

export type { ScheduleChangeDetails, ScheduledEvent, SchedulerView, ScheduleView };

export type SchedulerSlot = ScheduleSlot;

export interface SchedulerProps<T extends ScheduledEvent>
  extends ScheduleProps<T, SchedulerView>, Omit<ComponentProps<"div">, "children"> {
  weekStartsOn?: Weekday | undefined;
  startHour?: number | undefined;
  agendaDays?: number | undefined;
  onSlotSelect?: ((slot: SchedulerSlot, details: ChangeDetails) => void) | undefined;
}
