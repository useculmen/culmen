"use client";

import { classes } from "../classes.ts";
import type { LinkProps } from "./types.ts";

export function Link({
  tone = "accent",
  underline = "always",
  className,
  children,
  ...rest
}: LinkProps) {
  return (
    <a
      {...rest}
      className={classes("culmen-link", className)}
      data-tone={tone}
      data-underline={underline}
    >
      {children}
    </a>
  );
}
