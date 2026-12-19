import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/live-region";

type LiveRegionSpecProps = SpecProps<typeof spec>;

export interface LiveRegionProps
  extends
    LiveRegionSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof LiveRegionSpecProps | "aria-live"> {}

export function LiveRegion(props: LiveRegionProps) {
  const merged = merge({ politeness: "polite" } as const, props);
  const rest = omit(merged, "politeness", "class");
  return (
    <div
      {...rest}
      class={["culmen-live-region", merged.class]}
      aria-atomic="true"
      aria-live={merged.politeness}
    />
  );
}
