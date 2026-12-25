"use client";

import { attributeChange, numberFieldMessages } from "@culmen/core";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { NumberFieldProps } from "./types.ts";

export function NumberField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  min,
  max,
  step,
  largeStep,
  format,
  locale,
  value,
  defaultValue = null,
  onValueChange,
  decrementLabel,
  incrementLabel,
  ...rest
}: NumberFieldProps) {
  const { locale: appLocale, t } = useMessages(numberFieldMessages);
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
        <NumberInput
          {...defined({ name, min, max, step, largeStep, format, locale: locale ?? appLocale })}
          {...(value === undefined ? { defaultValue } : { value })}
          className="culmen-number-field"
          data-size={size}
          required={required}
          disabled={disabled}
          onValueChange={(next, details) => onValueChange?.(next, attributeChange(details))}
        >
          <NumberInputGroup className="culmen-number-field__group">
            <NumberInputDecrement
              className="culmen-number-field__decrement"
              aria-label={decrementLabel ?? t("numberField.decrement")}
            />
            <NumberInputControl {...rest} {...control} className="culmen-number-field__input" />
            <NumberInputIncrement
              className="culmen-number-field__increment"
              aria-label={incrementLabel ?? t("numberField.increment")}
            />
          </NumberInputGroup>
        </NumberInput>
      )}
    </Field>
  );
}
