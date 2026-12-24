import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/visually-hidden";
import type { ComponentPropsWithRef } from "react";

type VisuallyHiddenSpecProps = SpecProps<typeof spec>;

export interface VisuallyHiddenProps
  extends
    VisuallyHiddenSpecProps,
    Omit<ComponentPropsWithRef<"span">, keyof VisuallyHiddenSpecProps> {}
