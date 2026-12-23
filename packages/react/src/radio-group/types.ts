import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/radio-group";
import type { ComponentPropsWithRef } from "react";
import type { ChoiceItem, ChoiceItems } from "../choice-group.tsx";
import type { FieldText } from "../field/types.ts";

type RadioGroupSpecProps = SpecProps<typeof spec>;

export type RadioGroupOrientation = NonNullable<RadioGroupSpecProps["orientation"]>;

export type RadioGroupItemData = ChoiceItem;

export interface RadioGroupProps
  extends
    RadioGroupSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"fieldset">,
      keyof RadioGroupSpecProps | "children" | "defaultValue"
    > {
  items: ChoiceItems;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
