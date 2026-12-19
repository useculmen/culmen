import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/container";
import type { LayoutElement } from "../layout-element.ts";

type ContainerSpecProps = SpecProps<typeof spec>;

export interface ContainerProps
  extends ContainerSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ContainerSpecProps> {
  as?: LayoutElement;
}

export function Container(props: ContainerProps) {
  const merged = merge({ as: "div", size: "lg" } as const, props);
  const rest = omit(merged, "as", "size", "class");
  return (
    <Dynamic
      {...rest}
      component={merged.as}
      class={["culmen-container", merged.class]}
      data-size={merged.size}
    />
  );
}
