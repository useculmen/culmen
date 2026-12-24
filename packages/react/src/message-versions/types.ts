import type { ChangeDetails } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface MessageVersionsProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "defaultValue" | "onChange"
> {
  value?: number | undefined;
  defaultValue?: number | undefined;
  total: number;
  onValueChange?: ((value: number, details: ChangeDetails) => void) | undefined;
  previousLabel?: string | undefined;
  nextLabel?: string | undefined;
  status?: string | undefined;
}
