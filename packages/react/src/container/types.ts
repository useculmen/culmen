import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/container";
import type { HTMLAttributes, Ref } from "react";
import type { LayoutElement } from "../layout-element.ts";

type ContainerSpecProps = SpecProps<typeof spec>;

export interface ContainerProps
  extends ContainerSpecProps, Omit<HTMLAttributes<HTMLElement>, keyof ContainerSpecProps> {
  as?: LayoutElement;
  ref?: Ref<HTMLElement>;
}
