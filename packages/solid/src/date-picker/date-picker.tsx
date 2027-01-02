import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { DatePicker as UiDatePicker, DatePickerInput } from "@ui-sdk/solid/date-picker";
import { attributeChange, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/date-picker";
import { DatePopup, type DatePreset } from "./date-popup.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createDateProblem } from "./date-problem.ts";
import { attributed } from "../change.ts";

type DatePickerSpecProps = SpecProps<typeof spec>;

export type DatePickerSize = NonNullable<DatePickerSpecProps["size"]>;

type PickerOptions = Omit<
  ComponentProps<typeof UiDatePicker>,
  | "class"
  | "children"
  | "mode"
  | "required"
  | "disabled"
  | "value"
  | "defaultValue"
  | "onValueChange"
>;

export interface DatePickerProps
  extends
    DatePickerSpecProps,
    Omit<
      ComponentProps<typeof DatePickerInput>,
      keyof DatePickerSpecProps | "class" | "render" | "end"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  min?: string;
  max?: string;
  locale?: string;
  weekStartsOn?: PickerOptions["weekStartsOn"];
  today?: string;
  defaultMonth?: string;
  months?: number;
  presets?: readonly DatePreset<string>[];
  monthMenus?: boolean;
  clearable?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  month?: string;
  onMonthChange?: (month: string, details: ChangeDetails) => void;
}

export function DatePicker(props: DatePickerProps) {
  const { locale: appLocale } = useMessages({});
  const locale = () => {
    const chosen = props.locale ?? appLocale();
    return chosen === undefined ? {} : { locale: chosen };
  };
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, months: 1 } as const,
    props,
  );
  const problem = createDateProblem(
    () => merged.error,
    () => (merged.value === undefined ? merged.defaultValue : merged.value) ?? null,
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
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "min",
    "max",
    "locale",
    "weekStartsOn",
    "today",
    "defaultMonth",
    "months",
    "presets",
    "monthMenus",
    "clearable",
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
    ...(merged.name === undefined ? {} : { name: merged.name }),
    ...(problem.isUnlimited()
      ? {}
      : {
          ...(merged.min === undefined ? {} : { min: merged.min }),
          ...(merged.max === undefined ? {} : { max: merged.max }),
        }),
    ...locale(),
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
      control={rest}
      label={merged.label}
      description={merged.description}
      error={problem.error()}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid || problem.isFound()}
    >
      {(control) => (
        <UiDatePicker
          ref={problem.watch}
          controller={problem.controller}
          {...options()}
          presentation="auto"
          class="culmen-date-picker"
          data-size={merged.size}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value, details) => {
            if (!problem.isResetting())
              merged.onValueChange?.(value as string | null, attributeChange(details));
          }}
        >
          <DatePickerInput {...rest} {...control} class="culmen-date-picker__input" />
          <DatePopup
            months={merged.months}
            monthMenus={merged.monthMenus ?? false}
            clearable={merged.clearable ?? false}
            presets={merged.presets ?? []}
          />
        </UiDatePicker>
      )}
    </Field>
  );
}
