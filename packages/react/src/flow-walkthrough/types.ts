import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { FlowStep, FlowStepNext } from "@culmen/core/engines/walkthrough";
import type spec from "@culmen/core/specs/flow-walkthrough";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type { FlowStep, FlowStepNext };

type FlowWalkthroughSpecProps = SpecProps<typeof spec>;

export type FlowWalkthroughShape = NonNullable<FlowWalkthroughSpecProps["shape"]>;

export type FlowWalkthroughChangeReason =
  | "step-press"
  | "next-press"
  | "previous-press"
  | "flow-press"
  | "play";

export interface FlowWalkthroughProps<T extends FlowStep = FlowStep>
  extends
    FlowWalkthroughSpecProps,
    Omit<ComponentPropsWithRef<"section">, keyof FlowWalkthroughSpecProps | "children"> {
  "aria-label": string;
  steps: readonly T[];
  step?: string | null | undefined;
  defaultStep?: string | null | undefined;
  onStepChange?:
    | ((step: string | null, details: ChangeDetails<FlowWalkthroughChangeReason>) => void)
    | undefined;
  children?: ((step: T) => ReactNode) | undefined;
}
