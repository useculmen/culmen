import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/number-field";
import type { NumberInputControl } from "@ui-sdk/react/number-input";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type NumberFieldSpecProps = SpecProps<typeof spec>;

export type NumberFieldSize = NonNullable<NumberFieldSpecProps["size"]>;

export interface NumberFieldProps
  extends
    NumberFieldSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof NumberInputControl>,
      | keyof NumberFieldSpecProps
      | "className"
      | "render"
      | "name"
      | "onChange"
      | "min"
      | "max"
      | "step"
    > {
  className?: string | undefined;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: ChangeDetails) => void;
  decrementLabel?: string;
  incrementLabel?: string;
}
