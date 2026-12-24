import type { ChangeDetails, RequestRow } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type RequestInboxChangeReason = "item-press" | "item-removed";

export interface RequestInboxProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> {
  items: readonly RequestRow[];
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?:
    | ((value: string | null, details: ChangeDetails<RequestInboxChangeReason>) => void)
    | undefined;
  empty?: ReactNode;
  connection?: RunConnection | undefined;
}
