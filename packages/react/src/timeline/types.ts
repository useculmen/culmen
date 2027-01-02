import type { SpecProps } from "@culmen/core";
import type { TimelineEvent as TimelineEventData } from "@culmen/core/engines/time";
import type spec from "@culmen/core/specs/timeline";
import type { ComponentPropsWithRef, ReactNode } from "react";

type TimelineSpecProps = SpecProps<typeof spec>;

export interface TimelineEvent extends Omit<TimelineEventData, "title" | "description"> {
  title: ReactNode;
  description?: ReactNode;
}

export interface TimelineProps
  extends
    TimelineSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof TimelineSpecProps | "children"> {
  events: readonly TimelineEvent[];
  timeZone?: string;
}
