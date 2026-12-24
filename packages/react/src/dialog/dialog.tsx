"use client";

import { attributeChange, dialogMessages } from "@culmen/core";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import {
  Dialog as DialogRoot,
  DialogClose as DialogClosePart,
  DialogContent as DialogContentPart,
  DialogDescription as DialogDescriptionPart,
  DialogTitle as DialogTitlePart,
  DialogTrigger as DialogTriggerPart,
} from "@ui-sdk/react/dialog";
import { createContext, use, useEffect, useMemo, useState } from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ScrollBody } from "../scroll-body.tsx";
import type {
  DialogActionsProps,
  DialogBodyProps,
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
  const setChanged = use(Changed);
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
  const name = label ?? t("dialog.close");
  return (
    <DialogClosePart
      render={(attributes) => (
        <IconButton
          {...attributes}
          className="culmen-dialog__dismiss"
          icon={closeIcon}
          size="sm"
          aria-label={name}
        />
      )}
    />
  );
}

export function Content({
  size = "md",
  className,
  closeLabel,
  children,
  onInput,
  ref,
  ...rest
}: DialogContentProps) {
  const attach = useMemo(() => mergeRefs<HTMLDivElement | null>(ignoreEarlierEnter, ref), [ref]);
  const setChanged = use(Changed);
  return (
    <DialogContentPart
      {...rest}
      ref={attach}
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

export function Body(props: DialogBodyProps) {
  return <ScrollBody {...props} part="culmen-dialog__body" />;
}

export function Actions({ className, ...rest }: DialogActionsProps) {
  return <div {...rest} className={classes("culmen-dialog__actions", className)} />;
}
