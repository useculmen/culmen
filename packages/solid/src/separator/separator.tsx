import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import { Separator as UiSeparator } from "@ui-sdk/solid/separator";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/separator";

type SeparatorSpecProps = SpecProps<typeof spec>;

export type SeparatorOrientation = NonNullable<SeparatorSpecProps["orientation"]>;

export type SeparatorProps = Omit<
  ComponentProps<typeof UiSeparator>,
  "class" | keyof SeparatorSpecProps
> &
  SeparatorSpecProps & { class?: string };

export function Separator(props: SeparatorProps) {
  const rest = omit(props, "class");
  return <UiSeparator {...rest} class={["culmen-separator", props.class]} />;
}
