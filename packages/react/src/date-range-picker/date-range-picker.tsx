"use client";

import { attributeChange, dateRangePickerMessages } from "@culmen/core";
import {
  DatePicker as UiDatePicker,
  DatePickerInput,
  type DatePickerValue,
} from "@ui-sdk/react/date-picker";
import { CalendarPopup } from "../date-picker/calendar-popup.tsx";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useDateProblem } from "../date-picker/date-problem.ts";
import { useMessages } from "../locale/locale.tsx";
import type { DateRange, DateRangePickerProps } from "./types.ts";

export function DateRangePicker({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  startLabel,
  endLabel,
  startPlaceholder,
  endPlaceholder,
  startName,
  endName,
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  minDays,
  maxDays,
  locale,
  weekStartsOn,
  today,
  defaultMonth,
  months = 2,
  monthMenus = false,
  clearable = false,
  presets = [],
  defaultOpen,
  open,
  onOpenChange,
  month,
  onMonthChange,
  ...rest
}: DateRangePickerProps) {
  const problem = useDateProblem(error, value === undefined ? defaultValue : value);
  const { locale: appLocale, t } = useMessages(dateRangePickerMessages);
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
            startName,
            endName,
            ...(problem.isUnlimited ? {} : { min, max, minDays, maxDays }),
            locale: locale ?? appLocale,
            weekStartsOn,
            today,
            defaultMonth,
            defaultOpen,
            open,
            month,
          })}
          {...(value === undefined
            ? { defaultValue: defaultValue as DatePickerValue }
            : { value: value as DatePickerValue })}
          mode="range"
          presentation="auto"
          className="culmen-date-picker culmen-date-range-picker"
          role="group"
          aria-labelledby={control["aria-labelledby"]}
          data-size={size}
          months={months}
          required={required}
          disabled={disabled}
          onOpenChange={(next, details) => onOpenChange?.(next, attributeChange(details))}
          onMonthChange={(next, details) => onMonthChange?.(next, attributeChange(details))}
          onValueChange={(next, details) => {
            if (!problem.isResetting())
              onValueChange?.(next as DateRange | null, attributeChange(details));
          }}
        >
          <DatePickerInput
            {...rest}
            id={control.id}
            className="culmen-date-picker__input"
            aria-label={startLabel ?? t("dateRangePicker.start")}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            placeholder={startPlaceholder}
          />
          <span className="culmen-date-range-picker__separator" aria-hidden="true">
            –
          </span>
          <DatePickerInput
            end
            className="culmen-date-picker__input"
            aria-label={endLabel ?? t("dateRangePicker.end")}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            placeholder={endPlaceholder}
          />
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
