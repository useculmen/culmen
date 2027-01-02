import type { ChangeDetails, Choices, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/listbox";
import type { Listbox } from "@ui-sdk/react/listbox";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type ListboxSpecProps = SpecProps<typeof spec>;

export type ListboxValue<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string | null;

export interface ListboxProps<Multiple extends boolean = false>
  extends
    ListboxSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof Listbox<string, boolean>>,
      | keyof ListboxSpecProps
      | "className"
      | "render"
      | "children"
      | "items"
      | "multiple"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "controller"
    > {
  className?: string | undefined;
  items: Choices;
  multiple?: Multiple;
  value?: ListboxValue<Multiple>;
  defaultValue?: ListboxValue<Multiple>;
  onValueChange?: (value: ListboxValue<Multiple>, details: ChangeDetails) => void;
}
