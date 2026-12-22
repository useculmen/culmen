"use client";

import { classes } from "../classes.ts";
import type { ButtonGroupProps } from "./types.ts";

export function ButtonGroup({ orientation = "horizontal", className, ...rest }: ButtonGroupProps) {
  return (
    <div
      role="group"
      {...rest}
      className={classes("culmen-button-group", className)}
      data-orientation={orientation}
    />
  );
}
