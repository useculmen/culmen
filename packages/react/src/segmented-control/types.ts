import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/segmented-control";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type SegmentedControlSpecProps = SpecProps<typeof spec>;

export type SegmentedControlSize = NonNullable<SegmentedControlSpecProps["size"]>;

export interface SegmentedControlItemData {
  value: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends
    SegmentedControlSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"fieldset">,
      keyof SegmentedControlSpecProps | "children" | "defaultValue"
    > {
  items: readonly (string | SegmentedControlItemData)[];
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
