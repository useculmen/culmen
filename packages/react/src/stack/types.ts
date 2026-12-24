import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stack";
import type { HTMLAttributes, Ref } from "react";
import type { LayoutElement } from "../layout-element.ts";

type StackSpecProps = SpecProps<typeof spec>;

export interface StackProps
  extends StackSpecProps, Omit<HTMLAttributes<HTMLElement>, keyof StackSpecProps> {
  as?: LayoutElement;
  ref?: Ref<HTMLElement>;
}
