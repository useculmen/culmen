"use client";

import { classes } from "../classes.ts";
import type { KbdProps } from "./types.ts";

export function Kbd({ className, ...rest }: KbdProps) {
  return <kbd {...rest} className={classes("culmen-kbd", className)} />;
}
