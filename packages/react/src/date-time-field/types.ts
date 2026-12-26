import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/date-time-field";
import type { ComponentPropsWithRef } from "react";
import type { DatePickerCalendarProps } from "../date-picker/types.ts";
import type { FieldControlIds, FieldText } from "../field/types.ts";

type DateTimeFieldSpecProps = SpecProps<typeof spec>;

export type DateTimeFieldSize = NonNullable<DateTimeFieldSpecProps["size"]>;

export interface DateTimeFieldProps
  extends
    DateTimeFieldSpecProps,
    FieldText,
    FieldControlIds,
    Omit<
      ComponentPropsWithRef<"div">,
      | keyof DateTimeFieldSpecProps
      | keyof FieldText
      | keyof FieldControlIds
      | "children"
      | "defaultValue"
    >,
    Pick<
      DatePickerCalendarProps,
      "min" | "max" | "locale" | "weekStartsOn" | "today" | "defaultMonth" | "clearable"
    > {
  className?: string | undefined;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  timeZone?: string | undefined;
  hourCycle?: 12 | 24;
}
