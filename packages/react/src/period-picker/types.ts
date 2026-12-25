import type { ChangeDetails, PeriodUnit, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/period-picker";
import type { ComponentPropsWithRef } from "react";
import type { DatePreset } from "../date-picker/types.ts";
import type { FieldText } from "../field/types.ts";

type PeriodPickerSpecProps = SpecProps<typeof spec>;

export type PeriodPickerSize = NonNullable<PeriodPickerSpecProps["size"]>;

export interface PeriodPickerProps
  extends
    PeriodPickerSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof PeriodPickerSpecProps
      | "className"
      | "value"
      | "defaultValue"
      | "children"
      | "type"
      | "min"
      | "max"
      | "onKeyDown"
      | "onChange"
      | "onBlur"
    > {
  className?: string | undefined;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  min?: string;
  max?: string;
  locale?: string;
  today?: string;
  presets?: readonly DatePreset<string>[];
  clearable?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  year?: number;
  defaultYear?: number;
  onYearChange?: (year: number, details: ChangeDetails) => void;
}

export interface PeriodGridProps {
  unit: PeriodUnit;
  min: string | undefined;
  max: string | undefined;
  locale: string | undefined;
  value: string | null;
  today: string;
  year: number | undefined;
  defaultYear: number | undefined;
  onYearChange: ((year: number, details: ChangeDetails) => void) | undefined;
  onPick: (value: string, reason: string, event: Event) => void;
}

export interface PeriodPanelProps extends PeriodGridProps {
  anchor: HTMLElement;
  trigger: HTMLElement;
  open: boolean;
  onOpenChange: (open: boolean, details: ChangeDetails) => void;
  presets: readonly DatePreset<string>[];
}
