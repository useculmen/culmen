"use client";

import { breadcrumbMessages } from "@culmen/core";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { BreadcrumbItemProps, BreadcrumbRootProps } from "./types.ts";

export function Root({ separator = "chevron", className, children, ...rest }: BreadcrumbRootProps) {
  const { t } = useMessages(breadcrumbMessages);
  return (
    <nav
      aria-label={t("breadcrumb.label")}
      {...rest}
      className={classes("culmen-breadcrumb", className)}
      data-separator={separator}
    >
      <ol className="culmen-breadcrumb__list">{children}</ol>
    </nav>
  );
}

export function Item({
  current = false,
  switcher,
  className,
  children,
  ...rest
}: BreadcrumbItemProps) {
  return (
    <li className="culmen-breadcrumb__item">
      {current ? (
        <span className={classes("culmen-breadcrumb__page", className)} aria-current="page">
          {children}
        </span>
      ) : (
        <a {...rest} className={classes("culmen-breadcrumb__link", className)}>
          {children}
        </a>
      )}
      {switcher}
    </li>
  );
}
