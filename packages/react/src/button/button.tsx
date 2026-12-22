"use client";

import { Icon } from "../icon/icon.tsx";
import { buttonLook } from "./look.ts";
import type { ButtonProps } from "./types.ts";

export function Button({
  variant,
  danger,
  size,
  className,
  startIcon,
  endIcon,
  type = "button",
  loading = false,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      {...buttonLook({ variant, danger, size, className })}
      type={type}
      data-loading={loading ? "" : undefined}
      aria-disabled={loading ? "true" : rest["aria-disabled"]}
      onClick={loading ? (event) => event.preventDefault() : onClick}
    >
      {startIcon && <Icon icon={startIcon} className="culmen-button__icon" decorative />}
      <span className="culmen-button__label">{children}</span>
      {endIcon && <Icon icon={endIcon} className="culmen-button__icon" decorative />}
    </button>
  );
}
