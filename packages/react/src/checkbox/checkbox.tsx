"use client";

import { changeFrom } from "@culmen/core/controls";
import { classes } from "../classes.ts";
import type { CheckboxProps } from "./types.ts";

export function Checkbox({
  invalid = false,
  onCheckedChange,
  onChange,
  className,
  children,
  ...rest
}: CheckboxProps) {
  return (
    <label
      className={classes("culmen-checkbox", className)}
      data-disabled={rest.disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <input
        {...rest}
        type="checkbox"
        className="culmen-checkbox__input"
        aria-invalid={invalid ? "true" : undefined}
        onChange={(event) => {
          const input = event.currentTarget;
          const next = input.checked;
          const details = changeFrom("press", event.nativeEvent);
          onCheckedChange?.(next, details);
          if (details.canceled) input.checked = !next;
          onChange?.(event);
        }}
      />
      <span className="culmen-checkbox__label">{children}</span>
    </label>
  );
}
