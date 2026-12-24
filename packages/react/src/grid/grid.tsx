"use client";

import { createElement } from "react";
import { classes } from "../classes.ts";
import type { GridProps } from "./types.ts";

export function Grid({ as = "div", columns = "auto", gap = "4", className, ...rest }: GridProps) {
  return createElement(as, {
    ...rest,
    className: classes("culmen-grid", className),
    "data-columns": columns,
    "data-gap": gap,
  });
}
