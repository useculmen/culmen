"use client";

import { useId } from "react";
import { classes } from "../classes.ts";
import type { FieldProps } from "./types.ts";

const present = (content: unknown) =>
  content !== undefined && content !== null && content !== false;

export function Field({
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  children,
  ...rest
}: FieldProps) {
  const id = useId();
  const ids = {
    control: `${id}-control`,
    label: `${id}-label`,
    description: present(description) ? `${id}-description` : undefined,
    error: present(error) ? `${id}-error` : undefined,
  };
  return (
    <div
      {...rest}
      className={classes("culmen-field", className)}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <label className="culmen-field__label" id={ids.label} htmlFor={ids.control}>
        {label}
      </label>
      {children({
        id: ids.control,
        "aria-labelledby": ids.label,
        "aria-describedby": classes(ids.description, ids.error) || undefined,
        "aria-invalid": invalid ? "true" : undefined,
        required,
        disabled,
      })}
      {ids.description && (
        <p className="culmen-field__description" id={ids.description}>
          {description}
        </p>
      )}
      {ids.error && (
        <p className="culmen-field__error" id={ids.error}>
          {error}
        </p>
      )}
    </div>
  );
}
