"use client";

import { classes } from "../classes.ts";
import type { SpinnerProps } from "./types.ts";

export function Spinner({ size = "md", label, className, ...rest }: SpinnerProps) {
  return (
    <span {...rest} className={classes("culmen-spinner", className)} role="status" data-size={size}>
      <span className="culmen-spinner__label">{label}</span>
    </span>
  );
}
