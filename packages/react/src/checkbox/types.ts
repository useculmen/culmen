import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkbox";
import type { ComponentPropsWithRef, ReactNode } from "react";

type CheckboxSpecProps = SpecProps<typeof spec>;

export interface CheckboxProps
  extends
    CheckboxSpecProps,
    Omit<ComponentPropsWithRef<"input">, keyof CheckboxSpecProps | "type" | "children"> {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean, details: ChangeDetails) => void;
  description?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}
