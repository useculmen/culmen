"use client";

import { classes } from "../classes.ts";
import type { ShimmerProps } from "./types.ts";

export function Shimmer({ className, ...rest }: ShimmerProps) {
  return <span {...rest} className={classes("culmen-shimmer", className)} />;
}
