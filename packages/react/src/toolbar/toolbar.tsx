"use client";

import {
  Toolbar as UiToolbar,
  ToolbarButton as UiToolbarButton,
  ToolbarGroup as UiToolbarGroup,
  ToolbarLink as UiToolbarLink,
  ToolbarSeparator as UiToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import type {
  ToolbarButtonProps,
  ToolbarGroupProps,
  ToolbarLinkProps,
  ToolbarRootProps,
  ToolbarSeparatorProps,
} from "./types.ts";

export function Root({ className, ...rest }: ToolbarRootProps) {
  return <UiToolbar {...rest} className={classes("culmen-toolbar", className)} />;
}

export function Button({
  variant = "ghost",
  danger,
  size = "sm",
  className,
  ...rest
}: ToolbarButtonProps) {
  return <UiToolbarButton {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Link({ className, ...rest }: ToolbarLinkProps) {
  return <UiToolbarLink {...rest} className={classes("culmen-toolbar__link", className)} />;
}

export function Group({ className, ...rest }: ToolbarGroupProps) {
  return <UiToolbarGroup {...rest} className={classes("culmen-toolbar__group", className)} />;
}

export function Separator({ className, ...rest }: ToolbarSeparatorProps) {
  return (
    <UiToolbarSeparator {...rest} className={classes("culmen-toolbar__separator", className)} />
  );
}
