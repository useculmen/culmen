import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/time";
import type { ComponentPropsWithRef } from "react";

type TimeSpecProps = SpecProps<typeof spec>;

export type TimeFormat = NonNullable<TimeSpecProps["format"]>;

export interface TimeProps
  extends
    TimeSpecProps,
    Omit<ComponentPropsWithRef<"time">, "children" | "dateTime" | keyof TimeSpecProps> {
  value: string | number | Date;
  timeZone?: string | undefined;
}
