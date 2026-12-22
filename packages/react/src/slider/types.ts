import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/slider";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type SliderSpecProps = SpecProps<typeof spec>;

export interface SliderProps
  extends
    SliderSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof SliderSpecProps
      | "type"
      | "value"
      | "defaultValue"
      | "min"
      | "max"
      | "step"
      | "required"
      | "children"
    > {
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: ChangeDetails) => void;
}
