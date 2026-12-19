import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stack";

type StackSpecProps = SpecProps<typeof spec>;

export type LayoutElement =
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
  extends StackSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof StackSpecProps> {
  as?: LayoutElement;
}

export function Stack(props: StackProps) {
  const merged = merge(
    {
      as: "div",
      direction: "column",
      gap: "3",
      align: "stretch",
      justify: "start",
      wrap: false,
    } as const,
    props,
  );
  const rest = omit(merged, "as", "direction", "gap", "align", "justify", "wrap", "class");
  return (
    <Dynamic
      {...rest}
      component={merged.as}
      class={["culmen-stack", merged.class]}
      data-direction={merged.direction}
      data-gap={merged.gap}
      data-align={merged.align}
      data-justify={merged.justify}
      data-wrap={merged.wrap ? "" : undefined}
    />
  );
}
