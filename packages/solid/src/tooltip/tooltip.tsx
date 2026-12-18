import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type buttonSpec from "@culmen/core/specs/button";
import type spec from "@culmen/core/specs/tooltip";
import {
  Tooltip as TooltipRoot,
  TooltipContent as TooltipContentPart,
  TooltipTrigger as TooltipTriggerPart,
} from "@ui-sdk/solid/tooltip";

type TooltipSpecProps = SpecProps<typeof spec>;
type ButtonLook = Pick<SpecProps<typeof buttonSpec>, "variant" | "size">;

export type TooltipSide = NonNullable<TooltipSpecProps["side"]>;
export type TooltipAlign = NonNullable<TooltipSpecProps["align"]>;

export type TooltipRootProps = ComponentProps<typeof TooltipRoot>;

export interface TooltipContentProps
  extends
    TooltipSpecProps,
    Omit<ComponentProps<typeof TooltipContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

export interface TooltipTriggerProps
  extends ButtonLook, Omit<ComponentProps<typeof TooltipTriggerPart>, "class" | "render" | "size"> {
  class?: string;
}

function Trigger(props: TooltipTriggerProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <TooltipTriggerPart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Content(props: TooltipContentProps) {
  const merged = merge({ side: "top", align: "center", sideOffset: 6 } as const, props);
  const rest = omit(merged, "class");
  return <TooltipContentPart {...rest} class={["culmen-tooltip", merged.class]} />;
}

export const Tooltip = {
  Root: TooltipRoot,
  Trigger,
  Content,
};
