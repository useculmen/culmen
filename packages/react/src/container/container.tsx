"use client";

import { createElement } from "react";
import { classes } from "../classes.ts";
import type { ContainerProps } from "./types.ts";

export function Container({ as = "div", size = "lg", className, ...rest }: ContainerProps) {
  return createElement(as, {
    ...rest,
    className: classes("culmen-container", className),
    "data-size": size,
  });
}
