import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/tooltip";
import {
  Tooltip as TooltipRoot,
  TooltipContent as TooltipContentPart,
  TooltipTrigger as TooltipTriggerPart,
} from "@ui-sdk/solid/tooltip";
import { attributeChanges } from "../change.ts";

type TooltipSpecProps = SpecProps<typeof spec>;

export type TooltipSide = NonNullable<TooltipSpecProps["side"]>;
export type TooltipAlign = NonNullable<TooltipSpecProps["align"]>;

export type TooltipRootProps = ComponentProps<typeof TooltipRoot>;

export interface TooltipContentProps
  extends
    TooltipSpecProps,
    Omit<ComponentProps<typeof TooltipContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

export type TooltipTriggerProps = ButtonLookProps<ComponentProps<typeof TooltipTriggerPart>>;

const Trigger: (props: TooltipTriggerProps) => JSX.Element = withButtonLook(TooltipTriggerPart);

function Content(props: TooltipContentProps) {
  const merged = merge({ side: "top", align: "center", sideOffset: 6 } as const, props);
  const rest = omit(merged, "class");
  return <TooltipContentPart {...rest} class={["culmen-tooltip", merged.class]} />;
}

function Root(props: TooltipRootProps) {
  return <TooltipRoot {...attributeChanges(props, "onOpenChange")} />;
}

export const Tooltip = {
  Root,
  Trigger,
  Content,
};
