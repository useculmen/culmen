"use client";

import { attributeChange } from "@culmen/core";
import {
  HoverCard as HoverCardRoot,
  HoverCardContent as HoverCardContentPart,
  HoverCardTrigger as HoverCardTriggerPart,
} from "@ui-sdk/react/hover-card";
import { classes } from "../classes.ts";
import type { HoverCardContentProps, HoverCardRootProps, HoverCardTriggerProps } from "./types.ts";

export function Root({ onOpenChange, ...rest }: HoverCardRootProps) {
  return (
    <HoverCardRoot
      {...rest}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
    />
  );
}

export function Trigger(props: HoverCardTriggerProps) {
  return <HoverCardTriggerPart {...props} />;
}

export function Content({
  side = "bottom",
  align = "center",
  sideOffset = 6,
  className,
  ...rest
}: HoverCardContentProps) {
  return (
    <HoverCardContentPart
      {...rest}
      side={side}
      align={align}
      sideOffset={sideOffset}
      className={classes("culmen-hover-card", className)}
    />
  );
}
