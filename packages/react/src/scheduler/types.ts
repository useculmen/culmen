import type { ChangeDetails } from "@culmen/core";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  ScheduleView,
  Weekday,
} from "@culmen/core/engines/time";
import type { ScheduleSlot } from "@culmen/core/engines/time-primitive";
import type { ComponentProps } from "react";
import type { ScheduleProps } from "../schedule-types.ts";

export type { ScheduleChangeDetails, ScheduledEvent, ScheduleView };

export type SchedulerSlot = ScheduleSlot;

export interface SchedulerProps<T extends ScheduledEvent>
  extends ScheduleProps<T>, Omit<ComponentProps<"div">, "children"> {
  weekStartsOn?: Weekday | undefined;
  startHour?: number | undefined;
  onSlotSelect?: ((slot: SchedulerSlot, details: ChangeDetails) => void) | undefined;
}
