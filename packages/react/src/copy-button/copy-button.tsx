"use client";

import { announce } from "@culmen/core";
import { classes } from "../classes.ts";
import { CopyControl } from "../copy-control.tsx";
import type { CopyButtonProps } from "./types.ts";

export function CopyButton({ className, ...rest }: CopyButtonProps) {
  return (
    <CopyControl
      {...rest}
      className={classes("culmen-copy-button", className)}
      onStatus={(text, isRefused, button) => {
        if (text)
          announce(text, {
            from: button,
            priority: isRefused ? "now" : "next",
            level: isRefused ? "quiet" : "brief",
          });
      }}
    />
  );
}
