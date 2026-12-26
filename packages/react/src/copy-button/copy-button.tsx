"use client";

import { classes } from "../classes.ts";
import { announceCopy, CopyControl } from "../copy-control.tsx";
import type { CopyButtonProps } from "./types.ts";

export function CopyButton({ className, ...rest }: CopyButtonProps) {
  return (
    <CopyControl
      {...rest}
      className={classes("culmen-copy-button", className)}
      onStatus={announceCopy}
    />
  );
}
