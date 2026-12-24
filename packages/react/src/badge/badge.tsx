"use client";

import { classes } from "../classes.ts";
import type { BadgeProps } from "./types.ts";

export function Badge({ variant = "neutral", className, ...rest }: BadgeProps) {
  return <span {...rest} className={classes("culmen-badge", className)} data-variant={variant} />;
}
