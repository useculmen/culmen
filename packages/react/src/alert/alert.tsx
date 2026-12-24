"use client";

import { alertIcons, alertMessages } from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import type { AlertCloseProps, AlertPartProps, AlertProps, AlertRootProps } from "./types.ts";

export function Root({ variant = "neutral", icon, className, children, ...rest }: AlertRootProps) {
  return (
    <div
      {...rest}
      className={classes("culmen-alert", className)}
      data-variant={variant}
      data-own-icon={icon ? "" : undefined}
    >
      {icon !== false && (
        <Icon icon={icon ?? alertIcons[variant]} className="culmen-alert__icon" decorative />
      )}
      {children}
    </div>
  );
}

export function Title({ className, ...rest }: AlertPartProps) {
  return <div {...rest} className={classes("culmen-alert__title", className)} />;
}

export function Description({ className, ...rest }: AlertPartProps) {
  return <div {...rest} className={classes("culmen-alert__description", className)} />;
}

export function Actions({ className, ...rest }: AlertPartProps) {
  return <div {...rest} className={classes("culmen-alert__actions", className)} />;
}

export function Close({ label, size = "sm", className, ...rest }: AlertCloseProps) {
  const { t } = useMessages(alertMessages);
  return (
    <IconButton
      {...rest}
      size={size}
      className={classes("culmen-alert__close", className)}
      icon={closeIcon}
      aria-label={label ?? t("alert.close")}
    />
  );
}

export function WholeAlert({
  title,
  description,
  actions,
  onClose,
  closeLabel,
  ...rest
}: AlertProps) {
  return (
    <Root {...rest}>
      <Title>{title}</Title>
      {present(description) && <Description>{description}</Description>}
      {present(actions) && <Actions>{actions}</Actions>}
      {onClose && <Close label={closeLabel} onClick={() => onClose()} />}
    </Root>
  );
}
