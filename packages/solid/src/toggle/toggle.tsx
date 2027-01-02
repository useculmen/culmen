import type { ComponentProps } from "solid-js";
import { merge, omit } from "solid-js";
import { Toggle as UiToggle } from "@ui-sdk/solid/toggle";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toggle";
import { attributeChanges } from "../change.ts";

type ToggleSpecProps = SpecProps<typeof spec>;

export type ToggleVariant = NonNullable<ToggleSpecProps["variant"]>;
export type ToggleSize = NonNullable<ToggleSpecProps["size"]>;

export type ToggleProps = Omit<
  ComponentProps<typeof UiToggle>,
  "class" | "render" | keyof ToggleSpecProps
> &
  ToggleSpecProps & { class?: string };

export function Toggle(props: ToggleProps) {
  const merged = merge({ variant: "ghost", size: "md" } as const, props);
  const rest = omit(attributeChanges(merged, "onPressedChange"), "variant", "size", "class");
  return (
    <UiToggle
      {...rest}
      class={["culmen-toggle", merged.class]}
      data-variant={merged.variant}
      data-size={merged.size}
    />
  );
}
