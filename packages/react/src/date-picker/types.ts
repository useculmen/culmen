import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/date-picker";
import type { DatePickerInput, DatePickerOptions } from "@ui-sdk/react/date-picker";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type DatePickerSpecProps = SpecProps<typeof spec>;

export type DatePickerSize = NonNullable<DatePickerSpecProps["size"]>;

export interface DatePreset<Value> {
  label: string;
  value: Value;
}

export interface DatePickerCalendarProps {
  min?: string;
  max?: string;
  locale?: string;
  weekStartsOn?: NonNullable<DatePickerOptions["weekStartsOn"]>;
  today?: string;
  defaultMonth?: string;
  months?: number;
  monthMenus?: boolean;
  clearable?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  month?: string;
  onMonthChange?: (month: string, details: ChangeDetails) => void;
}

export interface DatePickerProps
  extends
    DatePickerSpecProps,
    FieldText,
    DatePickerCalendarProps,
    Omit<
      ComponentProps<typeof DatePickerInput>,
      keyof DatePickerSpecProps | keyof DatePickerCalendarProps | "className" | "render" | "end"
    > {
  className?: string | undefined;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  presets?: readonly DatePreset<string>[];
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
}
