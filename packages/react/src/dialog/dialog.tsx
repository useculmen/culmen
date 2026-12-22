"use client";

import { attributeChange, dialogMessages } from "@culmen/core";
import {
  Dialog as DialogRoot,
  DialogClose as DialogClosePart,
  DialogContent as DialogContentPart,
  DialogDescription as DialogDescriptionPart,
  DialogTitle as DialogTitlePart,
  DialogTrigger as DialogTriggerPart,
} from "@ui-sdk/react/dialog";
import { createContext, useContext, useEffect, useState } from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { closeIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type {
  DialogActionsProps,
  DialogCloseProps,
  DialogContentProps,
  DialogRootProps,
  DialogTextProps,
  DialogTriggerProps,
} from "./types.ts";

const Changed = createContext<(changed: boolean) => void>(() => {});

export function Root({ closeOnOutsidePress, onOpenChange, ...rest }: DialogRootProps) {
  const [changed, setChanged] = useState(false);
  const outsidePress = closeOnOutsidePress ?? (changed ? false : undefined);
  return (
    <Changed value={setChanged}>
      <DialogRoot
        {...rest}
        {...(outsidePress === undefined ? {} : { closeOnOutsidePress: outsidePress })}
        onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
      />
    </Changed>
  );
}

function StartUnchanged() {
  const setChanged = useContext(Changed);
  useEffect(() => setChanged(false), [setChanged]);
  return null;
}

export function Trigger({ variant, danger, size, className, ...rest }: DialogTriggerProps) {
  return <DialogTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Close({ variant, danger, size, className, ...rest }: DialogCloseProps) {
  return <DialogClosePart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

function Dismiss({ label }: { label: string | undefined }) {
  const { t } = useMessages(dialogMessages);
  return (
    <DialogClosePart
      {...buttonLook({
        variant: "ghost",
        size: "sm",
        className: "culmen-icon-button culmen-dialog__dismiss",
      })}
      aria-label={label ?? t("dialog.close")}
    >
      <span className="culmen-button__label">
        <Icon icon={closeIcon} size="sm" decorative />
      </span>
    </DialogClosePart>
  );
}

export function Content({
  size = "md",
  className,
  closeLabel,
  children,
  onInput,
  ...rest
}: DialogContentProps) {
  const setChanged = useContext(Changed);
  return (
    <DialogContentPart
      {...rest}
      className={classes("culmen-dialog", className)}
      data-size={size}
      onInput={(event) => {
        onInput?.(event);
        if ((event.target as Element).closest(".culmen-dialog") === event.currentTarget)
          setChanged(true);
      }}
    >
      {(state) => (
        <>
          <StartUnchanged />
          {typeof children === "function" ? children(state) : children}
          <Dismiss label={closeLabel} />
        </>
      )}
    </DialogContentPart>
  );
}

export function Title({ className, children }: DialogTextProps) {
  return (
    <DialogTitlePart className={classes("culmen-dialog__title", className)}>
      {children}
    </DialogTitlePart>
  );
}

export function Description({ className, children }: DialogTextProps) {
  return (
    <DialogDescriptionPart className={classes("culmen-dialog__description", className)}>
      {children}
    </DialogDescriptionPart>
  );
}

export function Actions({ className, ...rest }: DialogActionsProps) {
  return <div {...rest} className={classes("culmen-dialog__actions", className)} />;
}
