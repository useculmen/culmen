import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/hover-card";
import type { HoverCardContent, HoverCardProps, HoverCardTrigger } from "@ui-sdk/react/hover-card";
import type { ComponentProps } from "react";

type HoverCardSpecProps = SpecProps<typeof spec>;

export type HoverCardSide = NonNullable<HoverCardSpecProps["side"]>;
export type HoverCardAlign = NonNullable<HoverCardSpecProps["align"]>;

export type HoverCardRootProps = HoverCardProps;

export type HoverCardTriggerProps = Omit<ComponentProps<typeof HoverCardTrigger>, "render">;

export interface HoverCardContentProps
  extends
    HoverCardSpecProps,
    Omit<ComponentProps<typeof HoverCardContent>, "className" | "render" | "side" | "align"> {
  className?: string | undefined;
}
