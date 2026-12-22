"use client";

import { attributeChange } from "@culmen/core";
import {
  Tooltip as TooltipRoot,
  TooltipContent as TooltipContentPart,
  TooltipTrigger as TooltipTriggerPart,
} from "@ui-sdk/react/tooltip";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import type { TooltipContentProps, TooltipRootProps, TooltipTriggerProps } from "./types.ts";

export function Root({ onOpenChange, ...rest }: TooltipRootProps) {
  return (
    <TooltipRoot
      {...rest}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
    />
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: TooltipTriggerProps) {
  return <TooltipTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Content({
  side = "top",
  align = "center",
  sideOffset = 6,
  className,
  ...rest
}: TooltipContentProps) {
  return (
    <TooltipContentPart
      {...rest}
      side={side}
      align={align}
      sideOffset={sideOffset}
      className={classes("culmen-tooltip", className)}
    />
  );
}
