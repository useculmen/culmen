"use client";

import { attributeChange } from "@culmen/core";
import { Toggle as UiToggle } from "@ui-sdk/react/toggle";
import { classes } from "../classes.ts";
import type { ToggleProps } from "./types.ts";

export function Toggle({
  variant = "ghost",
  size = "md",
  className,
  onPressedChange,
  ...rest
}: ToggleProps) {
  return (
    <UiToggle
      {...rest}
      onPressedChange={(pressed, details) => onPressedChange?.(pressed, attributeChange(details))}
      className={classes("culmen-toggle", className)}
      data-variant={variant}
      data-size={size}
    />
  );
}
