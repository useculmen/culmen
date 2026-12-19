import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/heading";

type HeadingSpecProps = SpecProps<typeof spec>;

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps
  extends HeadingSpecProps, Omit<JSX.HTMLAttributes<HTMLHeadingElement>, keyof HeadingSpecProps> {
  level?: HeadingLevel;
}

export function Heading(props: HeadingProps) {
  const merged = merge({ level: 2, size: "lg" } as const, props);
  const rest = omit(merged, "level", "size", "class");
  return (
    <Dynamic
      {...rest}
      component={`h${merged.level}`}
      class={["culmen-heading", merged.class]}
      data-size={merged.size}
    />
  );
}
