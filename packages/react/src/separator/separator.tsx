"use client";

import { classes } from "../classes.ts";
import type { SeparatorProps } from "./types.ts";

export function Separator({
  orientation = "horizontal",
  decorative = false,
  className,
  ...rest
}: SeparatorProps) {
  return (
    <div
      {...rest}
      className={classes("culmen-separator", className)}
      role={decorative ? "none" : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      data-orientation={orientation}
    />
  );
}
