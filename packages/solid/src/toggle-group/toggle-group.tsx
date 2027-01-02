import type { ComponentProps } from "solid-js";
import { merge, omit } from "solid-js";
import { ToggleGroup as UiToggleGroup } from "@ui-sdk/solid/toggle";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toggle-group";
import { attributeChanges } from "../change.ts";

type ToggleGroupSpecProps = SpecProps<typeof spec>;

export type ToggleGroupOrientation = NonNullable<ToggleGroupSpecProps["orientation"]>;

export type ToggleGroupProps = Omit<
  ComponentProps<typeof UiToggleGroup>,
  "class" | "render" | keyof ToggleGroupSpecProps
> &
  ToggleGroupSpecProps & { class?: string };

export function ToggleGroup(props: ToggleGroupProps) {
  const merged = merge({ orientation: "horizontal" } as const, props);
  const rest = omit(attributeChanges(merged, "onValueChange"), "class");
  return <UiToggleGroup {...rest} class={["culmen-toggle-group", merged.class]} />;
}
