import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/date-range-picker";
import type { DatePickerInput } from "@ui-sdk/react/date-picker";
import type { ComponentProps } from "react";
import type { DatePickerCalendarProps, DatePreset } from "../date-picker/types.ts";
import type { FieldText } from "../field/types.ts";

type DateRangePickerSpecProps = SpecProps<typeof spec>;

export type DateRangePickerSize = NonNullable<DateRangePickerSpecProps["size"]>;

export type DateRange = readonly [start: string, end: string];

export interface DateRangePickerProps
  extends
    DateRangePickerSpecProps,
    FieldText,
    DatePickerCalendarProps,
    Omit<
      ComponentProps<typeof DatePickerInput>,
      | keyof DateRangePickerSpecProps
      | keyof DatePickerCalendarProps
      | "className"
      | "render"
      | "end"
      | "placeholder"
      | "aria-label"
    > {
  className?: string | undefined;
  startLabel?: string;
  endLabel?: string;
  startPlaceholder?: string;
  endPlaceholder?: string;
  startName?: string;
  endName?: string;
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  presets?: readonly DatePreset<DateRange>[];
  onValueChange?: (value: DateRange | null, details: ChangeDetails) => void;
  minDays?: number;
  maxDays?: number;
}
