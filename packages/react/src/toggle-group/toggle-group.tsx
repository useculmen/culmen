"use client";

import { attributeChange } from "@culmen/core";
import { ToggleGroup as UiToggleGroup } from "@ui-sdk/react/toggle";
import { classes } from "../classes.ts";
import type { ToggleGroupProps } from "./types.ts";

export function ToggleGroup({
  orientation = "horizontal",
  className,
  onValueChange,
  ...rest
}: ToggleGroupProps) {
  return (
    <UiToggleGroup
      {...rest}
      orientation={orientation}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      className={classes("culmen-toggle-group", className)}
    />
  );
}
