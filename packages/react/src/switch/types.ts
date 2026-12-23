import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/switch";
import type { ComponentPropsWithRef, ReactNode } from "react";

type SwitchSpecProps = SpecProps<typeof spec>;

export interface SwitchProps
  extends
    SwitchSpecProps,
    Omit<ComponentPropsWithRef<"input">, keyof SwitchSpecProps | "type" | "role" | "children"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean, details: ChangeDetails) => void;
  children: ReactNode;
}
