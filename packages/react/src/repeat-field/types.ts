import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { Weekday } from "@culmen/core/engines/time";
import type spec from "@culmen/core/specs/repeat-field";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type RepeatFieldSpecProps = SpecProps<typeof spec>;

export type RepeatFieldSize = NonNullable<RepeatFieldSpecProps["size"]>;

export interface RepeatFieldProps
  extends
    RepeatFieldSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"select">,
      | keyof RepeatFieldSpecProps
      | "className"
      | "value"
      | "defaultValue"
      | "children"
      | "name"
      | "multiple"
      | "onChange"
    > {
  className?: string | undefined;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  start?: string;
  timeZone?: string;
  locale?: string;
  weekStartsOn?: Weekday;
}
