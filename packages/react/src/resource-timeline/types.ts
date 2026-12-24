import type { ChangeDetails } from "@culmen/core";
import type { ScheduledEvent, ScheduleResource, Weekday } from "@culmen/core/engines/time";
import type { ResourceSlot } from "@culmen/core/engines/time-primitive";
import type { ComponentProps, ReactNode } from "react";
import type { ScheduleProps } from "../schedule-types.ts";

export type { ScheduleResource };

export type ResourceTimelineSlot = ResourceSlot;

export interface ResourceTimelineProps<T extends ScheduledEvent, R extends ScheduleResource>
  extends ScheduleProps<T>, Omit<ComponentProps<"div">, "children"> {
  resources: readonly R[];
  resourceLabel?: string | undefined;
  resourceContent?: ((resource: R) => ReactNode) | undefined;
  weekStartsOn?: Weekday | undefined;
  startHour?: number | undefined;
  onSlotSelect?: ((slot: ResourceTimelineSlot, details: ChangeDetails) => void) | undefined;
}
