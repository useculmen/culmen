"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { arriveAtPage } from "@culmen/core";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { present } from "../present.ts";
import type { PageHeaderProps } from "./types.ts";

export function PageHeader({
  title,
  description,
  status,
  breadcrumb,
  start,
  children,
  actions,
  documentTitle,
  focus = true,
  className,
  ...rest
}: PageHeaderProps) {
  const heading = useRef<HTMLDivElement>(null);
  const isHydrated = useHydrated();
  const [isFromServer] = useState(!isHydrated);
  const arrive = useEffectEvent(() =>
    arriveAtPage(heading.current!, { moveFocus: focus, isFromServer }),
  );
  useEffect(() => (title ? arrive() : undefined), [title]);
  return (
    <header {...rest} className={classes("culmen-page-header", className)}>
      {documentTitle !== undefined && <title>{documentTitle}</title>}
      {present(breadcrumb) && <div className="culmen-page-header__breadcrumb">{breadcrumb}</div>}
      {present(start) && <div className="culmen-page-header__start">{start}</div>}
      <div ref={heading} className="culmen-page-header__heading">
        <h1 className="culmen-page-header__title" tabIndex={-1}>
          {title}
        </h1>
        {present(status) && <div className="culmen-page-header__status">{status}</div>}
      </div>
      {present(description) && <div className="culmen-page-header__description">{description}</div>}
      {present(children) && <div className="culmen-page-header__content">{children}</div>}
      {present(actions) && <div className="culmen-page-header__actions">{actions}</div>}
    </header>
  );
}
