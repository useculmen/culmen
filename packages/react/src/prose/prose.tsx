"use client";

import { classes } from "../classes.ts";
import type { ProseProps } from "./types.ts";

export function Prose({ size = "md", className, ...rest }: ProseProps) {
  return <div {...rest} className={classes("culmen-prose", className)} data-size={size} />;
}
