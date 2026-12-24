import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/color-picker";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type ColorPickerSpecProps = SpecProps<typeof spec>;

export type ColorPickerSize = NonNullable<ColorPickerSpecProps["size"]>;

export interface ColorPickerProps
  extends
    ColorPickerSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof ColorPickerSpecProps
      | "value"
      | "defaultValue"
      | "children"
      | "type"
      | "onKeyDown"
      | "onChange"
    > {
  alpha?: boolean;
  presets?: readonly string[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export interface ColorPopupProps {
  anchor: HTMLElement;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alpha: boolean;
  presets: readonly string[];
}

export interface ColorPanelProps extends ColorPopupProps {
  value: string;
  onValueChange: (value: string, details: ChangeDetails) => void;
}
