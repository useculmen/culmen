"use client";

import { attributeChange } from "@culmen/core";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import {
  Popover as PopoverRoot,
  PopoverClose as PopoverClosePart,
  PopoverContent as PopoverContentPart,
  PopoverDescription as PopoverDescriptionPart,
  PopoverTitle as PopoverTitlePart,
  PopoverTrigger as PopoverTriggerPart,
} from "@ui-sdk/react/popover";
import { useMemo } from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverRootProps,
  PopoverTextProps,
  PopoverTriggerProps,
} from "./types.ts";

export function Root({ onOpenChange, ...rest }: PopoverRootProps) {
  return (
    <PopoverRoot
      {...rest}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
    />
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: PopoverTriggerProps) {
  return <PopoverTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Close({ variant, danger, size, className, ...rest }: PopoverCloseProps) {
  return <PopoverClosePart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Content({
  side = "bottom",
  align = "center",
  sideOffset = 8,
  className,
  ref,
  ...rest
}: PopoverContentProps) {
  const attach = useMemo(() => mergeRefs<HTMLDivElement | null>(ignoreEarlierEnter, ref), [ref]);
  return (
    <PopoverContentPart
      {...rest}
      ref={attach}
      side={side}
      align={align}
      sideOffset={sideOffset}
      className={classes("culmen-popover", className)}
    />
  );
}

export function Title({ className, children }: PopoverTextProps) {
  return (
    <PopoverTitlePart className={classes("culmen-popover__title", className)}>
      {children}
    </PopoverTitlePart>
  );
}

export function Description({ className, children }: PopoverTextProps) {
  return (
    <PopoverDescriptionPart className={classes("culmen-popover__description", className)}>
      {children}
    </PopoverDescriptionPart>
  );
}
