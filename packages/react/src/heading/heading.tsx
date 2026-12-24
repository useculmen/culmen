"use client";

import { classes } from "../classes.ts";
import type { HeadingProps } from "./types.ts";

export function Heading({ level = 2, size = "lg", className, ...rest }: HeadingProps) {
  const Element = `h${level}` as const;
  return <Element {...rest} className={classes("culmen-heading", className)} data-size={size} />;
}
