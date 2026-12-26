"use client";

import { Field } from "../field/field.tsx";
import { useTextChange } from "../text-change.ts";
import { GroupedInput } from "./grouped-input.tsx";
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
  groups,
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
      {(control) =>
        !groups ? (
          <input
            {...rest}
            {...control}
            {...text}
            {...(value === undefined ? { defaultValue } : { value })}
            className="culmen-text-field"
            data-size={size}
          />
        ) : (
          <GroupedInput
            {...rest}
            {...control}
            ref={ref}
            className="culmen-text-field"
            data-size={size}
            groups={groups}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            onInput={onInput}
          />
        )
      }
    </Field>
  );
}
