import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button-group";

type ButtonGroupSpecProps = SpecProps<typeof spec>;

export type ButtonGroupOrientation = NonNullable<ButtonGroupSpecProps["orientation"]>;

export interface ButtonGroupProps
  extends
    ButtonGroupSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ButtonGroupSpecProps> {}

export function ButtonGroup(props: ButtonGroupProps) {
  const merged = merge({ orientation: "horizontal" } as const, props);
  const rest = omit(merged, "orientation", "class");
  return (
    <div
      role="group"
      {...rest}
      class={["culmen-button-group", merged.class]}
      data-orientation={merged.orientation}
    />
  );
}
