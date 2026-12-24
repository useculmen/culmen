"use client";

import { classes } from "../classes.ts";
import type { LinkListItemProps, LinkListRootProps } from "./types.ts";

export function Root({ virtual = false, className, ...rest }: LinkListRootProps) {
  return (
    <ul
      {...rest}
      className={classes("culmen-link-list", className)}
      data-virtual={virtual ? "" : undefined}
    />
  );
}

export function Item({ current = false, className, children, ...rest }: LinkListItemProps) {
  return (
    <li className="culmen-link-list__item">
      <a
        {...rest}
        className={classes("culmen-link-list__link", className)}
        aria-current={current ? "true" : undefined}
      >
        {children}
      </a>
    </li>
  );
}
