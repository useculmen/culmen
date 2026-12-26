import type { ChangeDetails, JsonValue } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface JsonViewProps extends Omit<
  ComponentPropsWithRef<"div">,
  "aria-label" | "children"
> {
  "aria-label": string;
  value: JsonValue;
  expanded?: string[] | undefined;
  defaultExpanded?: string[] | undefined;
  onExpandedChange?: ((expanded: string[], details: ChangeDetails) => void) | undefined;
}
