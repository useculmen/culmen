import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text";
import type { HTMLAttributes, Ref } from "react";

type TextSpecProps = SpecProps<typeof spec>;

export type TextElement = "span" | "p" | "div" | "strong" | "em" | "small" | "label";

export interface TextProps
  extends TextSpecProps, Omit<HTMLAttributes<HTMLElement>, keyof TextSpecProps> {
  as?: TextElement;
  ref?: Ref<HTMLElement>;
}
