import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/hover-card";
import {
  HoverCard as HoverCardRoot,
  HoverCardContent as HoverCardContentPart,
  HoverCardTrigger,
} from "@ui-sdk/solid/hover-card";

type HoverCardSpecProps = SpecProps<typeof spec>;

export type HoverCardSide = NonNullable<HoverCardSpecProps["side"]>;
export type HoverCardAlign = NonNullable<HoverCardSpecProps["align"]>;

export type HoverCardRootProps = ComponentProps<typeof HoverCardRoot>;

export type HoverCardTriggerProps = ComponentProps<typeof HoverCardTrigger>;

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

export const HoverCard = {
  Root: HoverCardRoot,
  Trigger: HoverCardTrigger,
  Content,
};
