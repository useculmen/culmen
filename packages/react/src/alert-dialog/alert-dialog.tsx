"use client";

import { attributeChange } from "@culmen/core";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import {
  AlertDialog as AlertDialogRoot,
  AlertDialogClose as AlertDialogClosePart,
  AlertDialogContent as AlertDialogContentPart,
  AlertDialogDescription as AlertDialogDescriptionPart,
  AlertDialogTitle as AlertDialogTitlePart,
  AlertDialogTrigger as AlertDialogTriggerPart,
} from "@ui-sdk/react/alert-dialog";
import { useMemo } from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import { ScrollBody } from "../scroll-body.tsx";
import type {
  AlertDialogActionsProps,
  AlertDialogBodyProps,
  AlertDialogCloseProps,
  AlertDialogContentProps,
  AlertDialogRootProps,
  AlertDialogTextProps,
  AlertDialogTriggerProps,
} from "./types.ts";

export function Root({ onOpenChange, ...rest }: AlertDialogRootProps) {
  return (
    <AlertDialogRoot
      {...rest}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
    />
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: AlertDialogTriggerProps) {
  return <AlertDialogTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Close({ variant, danger, size, className, ...rest }: AlertDialogCloseProps) {
  return <AlertDialogClosePart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Content({ className, ref, ...rest }: AlertDialogContentProps) {
  const attach = useMemo(() => mergeRefs<HTMLDivElement | null>(ignoreEarlierEnter, ref), [ref]);
  return (
    <AlertDialogContentPart
      {...rest}
      ref={attach}
      className={classes("culmen-alert-dialog", className)}
    />
  );
}

export function Title({ className, children }: AlertDialogTextProps) {
  return (
    <AlertDialogTitlePart className={classes("culmen-alert-dialog__title", className)}>
      {children}
    </AlertDialogTitlePart>
  );
}

export function Description({ className, children }: AlertDialogTextProps) {
  return (
    <AlertDialogDescriptionPart className={classes("culmen-alert-dialog__description", className)}>
      {children}
    </AlertDialogDescriptionPart>
  );
}

export function Body(props: AlertDialogBodyProps) {
  return <ScrollBody {...props} part="culmen-alert-dialog__body" />;
}

export function Actions({ className, ...rest }: AlertDialogActionsProps) {
  return <div {...rest} className={classes("culmen-alert-dialog__actions", className)} />;
}
