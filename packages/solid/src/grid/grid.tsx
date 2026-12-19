import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/grid";
import type { LayoutElement } from "../layout-element.ts";

type GridSpecProps = SpecProps<typeof spec>;

export interface GridProps
  extends GridSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof GridSpecProps> {
  as?: LayoutElement;
}

export function Grid(props: GridProps) {
  const merged = merge({ as: "div", columns: "auto", gap: "4" } as const, props);
  const rest = omit(merged, "as", "columns", "gap", "class");
  return (
    <Dynamic
      {...rest}
      component={merged.as}
      class={["culmen-grid", merged.class]}
      data-columns={merged.columns}
      data-gap={merged.gap}
    />
  );
}
