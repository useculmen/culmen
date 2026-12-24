import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/grid";
import type { HTMLAttributes, Ref } from "react";
import type { LayoutElement } from "../layout-element.ts";

type GridSpecProps = SpecProps<typeof spec>;

export interface GridProps
  extends GridSpecProps, Omit<HTMLAttributes<HTMLElement>, keyof GridSpecProps> {
  as?: LayoutElement;
  ref?: Ref<HTMLElement>;
}
