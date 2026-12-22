import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  DatePicker as UiDatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/solid/date-picker";
import {
  dateRangePickerMessages,
  attributeChange,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/date-range-picker";
import { CalendarBody } from "../calendar/calendar.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { attributed } from "../change.ts";

type DateRangePickerSpecProps = SpecProps<typeof spec>;

export type DateRangePickerSize = NonNullable<DateRangePickerSpecProps["size"]>;

export type DateRange = readonly [start: string, end: string];

type PickerOptions = ComponentProps<typeof UiDatePicker>;

export interface DateRangePickerProps
  extends
    DateRangePickerSpecProps,
    Omit<
      ComponentProps<typeof DatePickerInput>,
      keyof DateRangePickerSpecProps | "class" | "end" | "placeholder" | "aria-label"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  startLabel?: string;
  endLabel?: string;
  startPlaceholder?: string;
  endPlaceholder?: string;
  startName?: string;
  endName?: string;
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (value: DateRange | null, details: ChangeDetails) => void;
  min?: string;
  max?: string;
  minDays?: number;
  maxDays?: number;
  locale?: string;
  weekStartsOn?: PickerOptions["weekStartsOn"];
  today?: string;
  defaultMonth?: string;
  months?: number;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  month?: string;
  onMonthChange?: (month: string, details: ChangeDetails) => void;
}

export function DateRangePicker(props: DateRangePickerProps) {
  const { t } = useMessages(dateRangePickerMessages);
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, months: 2 } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "startLabel",
    "endLabel",
    "startPlaceholder",
    "endPlaceholder",
    "startName",
    "endName",
    "value",
    "defaultValue",
    "onValueChange",
    "min",
    "max",
    "minDays",
    "maxDays",
    "locale",
    "weekStartsOn",
    "today",
    "defaultMonth",
    "months",
    "defaultOpen",
    "open",
    "onOpenChange",
    "month",
    "onMonthChange",
  );
  const options = () => ({
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? null }
      : { value: merged.value }),
    ...(merged.startName === undefined ? {} : { startName: merged.startName }),
    ...(merged.endName === undefined ? {} : { endName: merged.endName }),
    ...(merged.min === undefined ? {} : { min: merged.min }),
    ...(merged.max === undefined ? {} : { max: merged.max }),
    ...(merged.minDays === undefined ? {} : { minDays: merged.minDays }),
    ...(merged.maxDays === undefined ? {} : { maxDays: merged.maxDays }),
    ...(merged.locale === undefined ? {} : { locale: merged.locale }),
    ...(merged.weekStartsOn === undefined ? {} : { weekStartsOn: merged.weekStartsOn }),
    ...(merged.today === undefined ? {} : { today: merged.today }),
    ...(merged.defaultMonth === undefined ? {} : { defaultMonth: merged.defaultMonth }),
    ...(merged.defaultOpen === undefined ? {} : { defaultOpen: merged.defaultOpen }),
    ...(merged.open === undefined ? {} : { open: merged.open }),
    ...(merged.onOpenChange === undefined ? {} : { onOpenChange: attributed(merged.onOpenChange) }),
    ...(merged.month === undefined ? {} : { month: merged.month }),
    ...(merged.onMonthChange === undefined
      ? {}
      : { onMonthChange: attributed(merged.onMonthChange) }),
    months: merged.months,
  });
  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <UiDatePicker
          {...(options() as PickerOptions)}
          mode="range"
          class="culmen-date-picker culmen-date-range-picker"
          role="group"
          aria-labelledby={control["aria-labelledby"]}
          data-size={merged.size}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value, details) =>
            merged.onValueChange?.(value as DateRange | null, attributeChange(details))
          }
        >
          <DatePickerInput
            {...rest}
            id={control.id}
            class="culmen-date-picker__input"
            aria-label={merged.startLabel ?? t("dateRangePicker.start")}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            placeholder={merged.startPlaceholder}
          />
          <span class="culmen-date-range-picker__separator" aria-hidden="true">
            –
          </span>
          <DatePickerInput
            end
            class="culmen-date-picker__input"
            aria-label={merged.endLabel ?? t("dateRangePicker.end")}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            placeholder={merged.endPlaceholder}
          />
          <DatePickerTrigger
            class="culmen-button culmen-date-picker__trigger"
            data-variant="ghost"
            data-size="sm"
          />
          <DatePickerContent class="culmen-date-picker__content">
            <div class="culmen-calendar">
              <CalendarBody months={merged.months} />
            </div>
          </DatePickerContent>
        </UiDatePicker>
      )}
    </Field>
  );
}
