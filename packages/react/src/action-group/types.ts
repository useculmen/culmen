import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef } from "react";

export interface ActionGroupAction {
  value: string;
  label: string;
  icon?: IconSource | undefined;
  primary?: boolean | undefined;
  labelHidden?: boolean | undefined;
  keys?: string | undefined;
  disabled?: boolean | undefined;
}

export interface ActionGroupProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  actions: readonly ActionGroupAction[];
  onAction?: ((value: string) => void) | undefined;
}
