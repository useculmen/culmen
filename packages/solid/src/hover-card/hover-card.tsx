import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/hover-card";
import {
  HoverCard as HoverCardRoot,
  HoverCardContent as HoverCardContentPart,
  HoverCardTrigger as HoverCardTriggerPart,
} from "@ui-sdk/solid/hover-card";
import { attributeChanges } from "../change.ts";

type HoverCardSpecProps = SpecProps<typeof spec>;

export type HoverCardSide = NonNullable<HoverCardSpecProps["side"]>;
export type HoverCardAlign = NonNullable<HoverCardSpecProps["align"]>;

export type HoverCardRootProps = ComponentProps<typeof HoverCardRoot>;

export type HoverCardTriggerProps = Omit<ComponentProps<typeof HoverCardTriggerPart>, "render">;

export interface HoverCardContentProps
  extends
    HoverCardSpecProps,
    Omit<ComponentProps<typeof HoverCardContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

function Content(props: HoverCardContentProps) {
  const merged = merge({ side: "bottom", align: "center", sideOffset: 6 } as const, props);
  const rest = omit(merged, "class");
  return <HoverCardContentPart {...rest} class={["culmen-hover-card", merged.class]} />;
}

function Root(props: HoverCardRootProps) {
  return <HoverCardRoot {...attributeChanges(props, "onOpenChange")} />;
}

function Trigger(props: HoverCardTriggerProps) {
  return <HoverCardTriggerPart {...props} />;
}

export const HoverCard = {
  Root,
  Trigger,
  Content,
};
