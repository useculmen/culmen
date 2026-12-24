"use client";

import { createElement } from "react";
import { classes } from "../classes.ts";
import type { TextProps } from "./types.ts";

export function Text({
  as = "span",
  size = "md",
  tone = "default",
  weight = "regular",
  truncate = false,
  className,
  ...rest
}: TextProps) {
  return createElement(as, {
    ...rest,
    className: classes("culmen-text", className),
    "data-size": size,
    "data-tone": tone,
    "data-weight": weight,
    "data-truncate": truncate ? "" : undefined,
  });
}
