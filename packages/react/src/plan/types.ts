import type { PlanStep, PlanStepStatus, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/plan";
import type { ComponentPropsWithRef } from "react";

type PlanSpecProps = SpecProps<typeof spec>;

export interface PlanProps
  extends
    PlanSpecProps,
    Omit<ComponentPropsWithRef<"section">, keyof PlanSpecProps | "title" | "children"> {
  title: string;
  steps: readonly PlanStep[];
  statusLabels?: Partial<Record<PlanStepStatus, string>> | undefined;
}
