import type { ChangeDetails, RunTimelineRow } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface RunTimelineProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "defaultValue"
> {
  items: readonly RunTimelineRow[];
  start?: number | undefined;
  end?: number | undefined;
  time?: number | undefined;
  defaultTime?: number | undefined;
  onTimeChange?: ((time: number, details: ChangeDetails) => void) | undefined;
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null, details: ChangeDetails) => void) | undefined;
  expanded?: readonly string[] | undefined;
  defaultExpanded?: readonly string[] | undefined;
  onExpandedChange?: ((expanded: string[], details: ChangeDetails) => void) | undefined;
}
