"use client";

import { attributeChange } from "@culmen/core";
import {
  Drawer as DrawerRoot,
  DrawerBackdrop as DrawerBackdropPart,
  DrawerClose as DrawerClosePart,
  DrawerContent as DrawerContentPart,
  DrawerDescription as DrawerDescriptionPart,
  DrawerTitle as DrawerTitlePart,
  DrawerTrigger as DrawerTriggerPart,
} from "@ui-sdk/react/drawer";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import type {
  DrawerCloseProps,
  DrawerContentProps,
  DrawerRootProps,
  DrawerTextProps,
  DrawerTriggerProps,
} from "./types.ts";

export function Root({
  side = "right",
  onOpenChange,
  onSnapPointChange,
  ...rest
}: DrawerRootProps) {
  return (
    <DrawerRoot
      {...rest}
      side={side}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
      onSnapPointChange={(point, details) => onSnapPointChange?.(point, attributeChange(details))}
    />
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: DrawerTriggerProps) {
  return <DrawerTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Close({ variant, danger, size, className, ...rest }: DrawerCloseProps) {
  return <DrawerClosePart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Content({ className, ...rest }: DrawerContentProps) {
  return (
    <>
      <DrawerBackdropPart className="culmen-drawer__backdrop" />
      <DrawerContentPart {...rest} className={classes("culmen-drawer", className)} />
    </>
  );
}

export function Title({ className, children }: DrawerTextProps) {
  return (
    <DrawerTitlePart className={classes("culmen-drawer__title", className)}>
      {children}
    </DrawerTitlePart>
  );
}

export function Description({ className, children }: DrawerTextProps) {
  return (
    <DrawerDescriptionPart className={classes("culmen-drawer__description", className)}>
      {children}
    </DrawerDescriptionPart>
  );
}
