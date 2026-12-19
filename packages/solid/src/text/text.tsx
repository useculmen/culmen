import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text";

type TextSpecProps = SpecProps<typeof spec>;

export type TextElement = "span" | "p" | "div" | "strong" | "em" | "small" | "label";

export interface TextProps
  extends TextSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof TextSpecProps> {
  as?: TextElement;
}

export function Text(props: TextProps) {
  const merged = merge(
    { as: "span", size: "md", tone: "default", weight: "regular", truncate: false } as const,
    props,
  );
  const rest = omit(merged, "as", "size", "tone", "weight", "truncate", "class");
  return (
    <Dynamic
      {...rest}
      component={merged.as}
      class={["culmen-text", merged.class]}
      data-size={merged.size}
      data-tone={merged.tone}
      data-weight={merged.weight}
      data-truncate={merged.truncate ? "" : undefined}
    />
  );
}
