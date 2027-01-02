import type { ChangeDetails, GroupedToolCall } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ToolCallGroupProps<T extends GroupedToolCall = GroupedToolCall> extends Omit<
  ComponentPropsWithRef<"div">,
  "children"
> {
  calls: readonly T[];
  duration?: number | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  children: (call: T) => ReactNode;
}
