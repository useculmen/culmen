import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/ai-label";
import type { ComponentPropsWithRef } from "react";

type AiLabelSpecProps = SpecProps<typeof spec>;

export type AiWork = NonNullable<AiLabelSpecProps["work"]>;
export type AiConfidence = NonNullable<AiLabelSpecProps["confidence"]>;

export interface AiLabelProps
  extends AiLabelSpecProps, Omit<ComponentPropsWithRef<"span">, keyof AiLabelSpecProps> {}
