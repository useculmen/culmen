"use client";

import { Field } from "../field/field.tsx";
import { useTextChange } from "../text-change.ts";
import type { TextFieldProps } from "./types.ts";

export function TextField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  value,
  defaultValue,
  onValueChange,
  onInput,
  ref,
  ...rest
}: TextFieldProps) {
  const text = useTextChange({ value, defaultValue, onValueChange, onInput, ref });
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <input
          {...rest}
          {...control}
          {...text}
          {...(value === undefined ? { defaultValue } : { value })}
          className="culmen-text-field"
          data-size={size}
        />
      )}
    </Field>
  );
}
