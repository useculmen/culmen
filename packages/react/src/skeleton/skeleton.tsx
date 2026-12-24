"use client";

import { classes } from "../classes.ts";
import type { SkeletonProps } from "./types.ts";

export function Skeleton({ shape = "rectangle", className, ...rest }: SkeletonProps) {
  return (
    <div
      {...rest}
      className={classes("culmen-skeleton", className)}
      data-shape={shape}
      aria-hidden="true"
    />
  );
}
