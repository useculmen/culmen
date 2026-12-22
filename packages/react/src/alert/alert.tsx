"use client";

import { alertIcons } from "@culmen/core";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { present } from "../present.ts";
import type { AlertPartProps, AlertProps, AlertRootProps } from "./types.ts";

export function Root({
  variant = "neutral",
  icon = alertIcons[variant],
  className,
  children,
  ...rest
}: AlertRootProps) {
  return (
    <div {...rest} className={classes("culmen-alert", className)} data-variant={variant}>
      {icon !== false && <Icon icon={icon} className="culmen-alert__icon" decorative />}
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

export function WholeAlert({ title, description, ...rest }: AlertProps) {
  return (
    <Root {...rest}>
      <Title>{title}</Title>
      {present(description) && <Description>{description}</Description>}
    </Root>
  );
}
