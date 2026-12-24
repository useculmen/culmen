"use client";

import { classes } from "../classes.ts";
import type { VisuallyHiddenProps } from "./types.ts";

export function VisuallyHidden({ focusable = false, className, ...rest }: VisuallyHiddenProps) {
  return (
    <span
      {...rest}
      className={classes("culmen-visually-hidden", className)}
      data-focusable={focusable ? "" : undefined}
    />
  );
}
