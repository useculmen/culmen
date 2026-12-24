import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stack";
import type { HTMLAttributes, Ref } from "react";

type StackSpecProps = SpecProps<typeof spec>;

export type StackElement =
  | "div"
  | "section"
  | "article"
  | "main"
  | "aside"
  | "header"
  | "footer"
  | "nav"
  | "ul"
  | "ol"
  | "form";

export interface StackProps
  extends StackSpecProps, Omit<HTMLAttributes<HTMLElement>, keyof StackSpecProps> {
  as?: StackElement;
  ref?: Ref<HTMLElement>;
}
