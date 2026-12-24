"use client";

import { errorSummaryMessages } from "@culmen/core";
import { focusField } from "@culmen/core/controls";
import { errorIcon } from "@culmen/icons";
import { useEffect, useId, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { ErrorSummaryError, ErrorSummaryProps } from "./types.ts";

const keysOf = (errors: readonly ErrorSummaryError[]) => {
  const seen = new Map<string, number>();
  return errors.map(({ field = "", message }) => {
    const name = `${field} ${message}`;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return `${count} ${name}`;
  });
};

export function ErrorSummary({
  title,
  errors,
  autoFocus = true,
  className,
  ref,
  ...rest
}: ErrorSummaryProps) {
  const { t } = useMessages(errorSummaryMessages);
  const titleId = useId();
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const focusFirst = useRef(autoFocus);
  useEffect(() => {
    if (focusFirst.current) root.current?.focus();
  }, []);
  const keys = keysOf(errors);
  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-error-summary", className)}
      role="alert"
      tabIndex={-1}
      aria-labelledby={titleId}
    >
      <Icon className="culmen-error-summary__icon" icon={errorIcon} decorative />
      <h2 className="culmen-error-summary__title" id={titleId}>
        {title ?? t("errorSummary.title")}
      </h2>
      <ul className="culmen-error-summary__list">
        {errors.map(({ field, message }, index) => (
          <li key={keys[index]} className="culmen-error-summary__item">
            {field ? (
              <a
                className="culmen-error-summary__link"
                href={`#${field}`}
                onClick={(event) => {
                  if (focusField(event.currentTarget, field)) event.preventDefault();
                }}
              >
                {message}
              </a>
            ) : (
              message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
