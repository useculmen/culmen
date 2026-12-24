"use client";

import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import type { ButtonLinkProps } from "./types.ts";

export function ButtonLink({
  variant,
  size,
  className,
  startIcon,
  endIcon,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <a
      {...rest}
      {...buttonLook({ variant, size, className: classes("culmen-button-link", className) })}
    >
      {startIcon && <Icon icon={startIcon} className="culmen-button__icon" decorative />}
      <span className="culmen-button__label">{children}</span>
      {endIcon && <Icon icon={endIcon} className="culmen-button__icon" decorative />}
    </a>
  );
}
