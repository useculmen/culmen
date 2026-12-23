import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/range-slider";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type RangeSliderSpecProps = SpecProps<typeof spec>;

export type RangeSliderValue = [number, number];

export interface RangeSliderProps
  extends
    RangeSliderSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"fieldset">,
      keyof RangeSliderSpecProps | "children" | "defaultValue" | "onInput"
    > {
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  startLabel?: string;
  endLabel?: string;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: RangeSliderValue, details: ChangeDetails) => void;
}
