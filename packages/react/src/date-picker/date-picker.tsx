"use client";

import { attributeChange } from "@culmen/core";
import { DatePicker as UiDatePicker, DatePickerInput } from "@ui-sdk/react/date-picker";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { CalendarPopup } from "./calendar-popup.tsx";
import type { DatePickerProps } from "./types.ts";

export function DatePicker({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  locale,
  weekStartsOn,
  today,
  defaultMonth,
  months = 1,
  monthMenus = false,
  clearable = false,
  presets = [],
  defaultOpen,
  open,
  onOpenChange,
  month,
  onMonthChange,
  ...rest
}: DatePickerProps) {
  return (
    <Field
      className={className}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <UiDatePicker
          {...defined({
            name,
            min,
            max,
            locale,
            weekStartsOn,
            today,
            defaultMonth,
            defaultOpen,
            open,
            month,
          })}
          {...(value === undefined ? { defaultValue } : { value })}
          className="culmen-date-picker"
          data-size={size}
          months={months}
          required={required}
          disabled={disabled}
          onOpenChange={(next, details) => onOpenChange?.(next, attributeChange(details))}
          onMonthChange={(next, details) => onMonthChange?.(next, attributeChange(details))}
          onValueChange={(next, details) =>
            onValueChange?.(next as string | null, attributeChange(details))
          }
        >
          <DatePickerInput {...rest} {...control} className="culmen-date-picker__input" />
          <CalendarPopup
            months={months}
            monthMenus={monthMenus}
            clearable={clearable}
            presets={presets}
          />
        </UiDatePicker>
      )}
    </Field>
  );
}
