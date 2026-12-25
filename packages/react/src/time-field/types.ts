import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/time-field";
import type { ComponentPropsWithRef } from "react";
import type { FieldControlIds, FieldText } from "../field/types.ts";

type TimeFieldSpecProps = SpecProps<typeof spec>;

export type TimeFieldSize = NonNullable<TimeFieldSpecProps["size"]>;

export interface TimeFieldProps
  extends
    TimeFieldSpecProps,
    FieldText,
    FieldControlIds,
    Omit<
      ComponentPropsWithRef<"div">,
      | keyof TimeFieldSpecProps
      | keyof FieldText
      | keyof FieldControlIds
      | "children"
      | "defaultValue"
    > {
  className?: string | undefined;
  name?: string;
  min?: string;
  max?: string;
  granularity?: "hour" | "minute" | "second";
  hourCycle?: 12 | 24;
  locale?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
}
