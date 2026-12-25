"use client";

import { attributeChange } from "@culmen/core";
import { TimeInput, TimeInputSegment } from "@ui-sdk/react/time-input";
import type { ComponentProps } from "react";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { TimeFieldProps } from "./types.ts";

export function TimeField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  id,
  "aria-describedby": describedBy,
  name,
  min,
  max,
  granularity,
  hourCycle,
  locale,
  value,
  defaultValue = null,
  onValueChange,
  ...rest
}: TimeFieldProps) {
  const { locale: appLocale } = useMessages({});
  return (
    <Field
      className={className}
      control={{ id, "aria-describedby": describedBy }}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <TimeInput
          {...(rest as ComponentProps<typeof TimeInput>)}
          {...defined({ name, min, max, granularity, hourCycle, locale: locale ?? appLocale })}
          {...(value === undefined ? { defaultValue } : { value })}
          id={control.id}
          aria-labelledby={control["aria-labelledby"]}
          aria-describedby={control["aria-describedby"]}
          className="culmen-time-field"
          data-size={size}
          required={required}
          disabled={disabled}
          onValueChange={(next, details) => onValueChange?.(next, attributeChange(details))}
        >
          {(state) =>
            state.segments.map((segment) => (
              <TimeInputSegment
                key={segment.key}
                segment={segment}
                className={
                  segment.editable ? "culmen-time-field__segment" : "culmen-time-field__literal"
                }
                aria-invalid={segment.editable ? control["aria-invalid"] : undefined}
              />
            ))
          }
        </TimeInput>
      )}
    </Field>
  );
}
