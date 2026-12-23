import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/separator";

type SeparatorSpecProps = SpecProps<typeof spec>;

export type SeparatorOrientation = NonNullable<SeparatorSpecProps["orientation"]>;

export interface SeparatorProps
  extends
    SeparatorSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SeparatorSpecProps | "children"> {
  decorative?: boolean;
}

export function Separator(props: SeparatorProps) {
  const merged = merge({ orientation: "horizontal", decorative: false } as const, props);
  const rest = omit(merged, "orientation", "decorative", "class");
  return (
    <div
      {...rest}
      class={["culmen-separator", merged.class]}
      role={merged.decorative ? "none" : "separator"}
      aria-orientation={merged.decorative ? undefined : merged.orientation}
      data-orientation={merged.orientation}
    />
  );
}
