import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button-group";
import type { ComponentPropsWithRef } from "react";

type ButtonGroupSpecProps = SpecProps<typeof spec>;

export type ButtonGroupOrientation = NonNullable<ButtonGroupSpecProps["orientation"]>;

export interface ButtonGroupProps
  extends ButtonGroupSpecProps, Omit<ComponentPropsWithRef<"div">, keyof ButtonGroupSpecProps> {}
