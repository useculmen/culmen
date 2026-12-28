"use client";

import {
  listenForUndo,
  pressToastAction,
  sharedAnnouncer,
  toastIcons,
  toastMessages,
} from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import {
  Toast as ToastPart,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { useEffect } from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { toast } from "./queue.ts";
import type { ToasterProps } from "./types.ts";

export function Toaster({
  side = "bottom",
  align = "end",
  toaster = toast,
  className,
  closeLabel,
  "aria-label": label,
  ...rest
}: ToasterProps) {
  const { t } = useMessages(toastMessages);
  const closeName = closeLabel ?? t("toast.close");
  useEffect(() => void sharedAnnouncer(), []);
  useEffect(() => listenForUndo(() => toaster), [toaster]);
  return (
    <ToastRegion
      {...rest}
      side={side}
      align={align}
      toaster={toaster}
      aria-label={label ?? t("toast.region")}
      className={classes("culmen-toast-region", className)}
    >
      {(shown) => (
        <ToastPart className="culmen-toast">
          <Icon className="culmen-toast__icon" icon={toastIcons[shown.type]} decorative />
          <div className="culmen-toast__content">
            <ToastTitle className="culmen-toast__title" />
            <ToastDescription className="culmen-toast__description" />
          </div>
          <ToastAction
            {...buttonLook({ variant: "outline", size: "sm" })}
            {...(shown.action && { onAction: pressToastAction(() => toaster, shown.id) })}
          />
          <ToastClose
            aria-label={closeName}
            render={(attributes) => (
              <IconButton {...attributes} icon={closeIcon} size="sm" aria-label={closeName} />
            )}
          />
        </ToastPart>
      )}
    </ToastRegion>
  );
}
