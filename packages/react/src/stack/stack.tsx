"use client";

import { createElement } from "react";
import { classes } from "../classes.ts";
import type { StackProps } from "./types.ts";

export function Stack({
  as = "div",
  direction = "column",
  gap = "3",
  align = "stretch",
  justify = "start",
  wrap = false,
  className,
  ...rest
}: StackProps) {
  return createElement(as, {
    ...rest,
    className: classes("culmen-stack", className),
    "data-direction": direction,
    "data-gap": gap,
    "data-align": align,
    "data-justify": justify,
    "data-wrap": wrap ? "" : undefined,
  });
}
