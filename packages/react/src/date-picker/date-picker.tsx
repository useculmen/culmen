"use client";

import { attributeChange } from "@culmen/core";
import { DatePicker as UiDatePicker, DatePickerInput } from "@ui-sdk/react/date-picker";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useDateProblem } from "./date-problem.ts";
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
  const { locale: appLocale } = useMessages({});
  const problem = useDateProblem(error, value === undefined ? defaultValue : value);
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={problem.error}
      required={required}
      disabled={disabled}
      invalid={invalid || problem.isFound}
    >
      {(control) => (
        <UiDatePicker
          ref={problem.watch}
          controller={problem.controller}
          {...defined({
            name,
            ...(problem.isUnlimited ? {} : { min, max }),
            locale: locale ?? appLocale,
            weekStartsOn,
            today,
            defaultMonth,
            defaultOpen,
            open,
            month,
          })}
          {...(value === undefined ? { defaultValue } : { value })}
          presentation="auto"
          className="culmen-date-picker"
          data-size={size}
          months={months}
          required={required}
          disabled={disabled}
          onOpenChange={(next, details) => onOpenChange?.(next, attributeChange(details))}
          onMonthChange={(next, details) => onMonthChange?.(next, attributeChange(details))}
          onValueChange={(next, details) => {
            if (!problem.isResetting())
              onValueChange?.(next as string | null, attributeChange(details));
          }}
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
