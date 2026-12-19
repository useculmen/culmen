import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/visually-hidden";

type VisuallyHiddenSpecProps = SpecProps<typeof spec>;

export interface VisuallyHiddenProps
  extends
    VisuallyHiddenSpecProps,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof VisuallyHiddenSpecProps> {}

export function VisuallyHidden(props: VisuallyHiddenProps) {
  const merged = merge({ focusable: false } as const, props);
  const rest = omit(merged, "focusable", "class");
  return (
    <span
      {...rest}
      class={["culmen-visually-hidden", merged.class]}
      data-focusable={merged.focusable ? "" : undefined}
    />
  );
}
