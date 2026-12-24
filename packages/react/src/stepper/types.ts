import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stepper";
import type { ComponentPropsWithRef } from "react";

type StepperSpecProps = SpecProps<typeof spec>;

export type StepperOrientation = NonNullable<StepperSpecProps["orientation"]>;

export interface StepperStep {
  label: string;
  description?: string | undefined;
  invalid?: boolean | undefined;
  reachable?: boolean | undefined;
}

export interface StepperProps
  extends
    StepperSpecProps,
    Omit<ComponentPropsWithRef<"nav">, keyof StepperSpecProps | "children"> {
  steps: readonly StepperStep[];
  current: number;
  onCurrentChange?: ((current: number, details: ChangeDetails) => void) | undefined;
  completedLabel?: string | undefined;
}
