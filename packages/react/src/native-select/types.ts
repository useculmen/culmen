import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/native-select";
import type { ComponentPropsWithRef } from "react";
import type { ChoiceItem, ChoiceItems } from "../choice-group.tsx";
import type { FieldText } from "../field/types.ts";

type NativeSelectSpecProps = SpecProps<typeof spec>;

export type NativeSelectSize = NonNullable<NativeSelectSpecProps["size"]>;

export type NativeSelectItemData = ChoiceItem;

export interface NativeSelectProps
  extends
    NativeSelectSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"select">,
      keyof NativeSelectSpecProps | "value" | "defaultValue" | "children" | "multiple"
    > {
  items: ChoiceItems;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
