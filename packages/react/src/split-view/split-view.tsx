"use client";

import { classes } from "../classes.ts";
import type { SplitViewPaneProps, SplitViewRootProps } from "./types.ts";

export function Root({ open = false, className, ...rest }: SplitViewRootProps) {
  return (
    <div
      {...rest}
      className={classes("culmen-split-view", className)}
      data-open={open ? "" : undefined}
    />
  );
}

export function List({ className, ...rest }: SplitViewPaneProps) {
  return <div {...rest} className={classes("culmen-split-view__list", className)} />;
}

export function Detail({ className, ...rest }: SplitViewPaneProps) {
  return <div {...rest} className={classes("culmen-split-view__detail", className)} />;
}
