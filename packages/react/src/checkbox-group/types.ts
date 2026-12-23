import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkbox-group";
import type { ComponentPropsWithRef } from "react";
import type { ChoiceItem, ChoiceItems } from "../choice-group.tsx";
import type { FieldText } from "../field/types.ts";

type CheckboxGroupSpecProps = SpecProps<typeof spec>;

export type CheckboxGroupOrientation = NonNullable<CheckboxGroupSpecProps["orientation"]>;

export type CheckboxGroupItemData = ChoiceItem;

export interface CheckboxGroupProps
  extends
    CheckboxGroupSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"fieldset">,
      keyof CheckboxGroupSpecProps | "children" | "defaultValue"
    > {
  items: ChoiceItems;
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}
