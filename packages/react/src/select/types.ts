import type { ChangeDetails, Choice, Choices, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/select";
import type { SelectTrigger } from "@ui-sdk/react/select";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";

type SelectSpecProps = SpecProps<typeof spec>;

export type SelectSize = NonNullable<SelectSpecProps["size"]>;

export type SelectItemData = Choice;

export type SelectValueOf<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string | null;

export interface SelectProps<Multiple extends boolean = false>
  extends
    SelectSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof SelectTrigger>,
      keyof SelectSpecProps | "children" | "className" | "render" | "name" | "type"
    > {
  className?: string | undefined;
  items: Choices;
  placeholder?: string;
  name?: string;
  multiple?: Multiple;
  searchable?: boolean;
  clearable?: boolean;
  value?: SelectValueOf<Multiple>;
  defaultValue?: SelectValueOf<Multiple>;
  onValueChange?: (value: SelectValueOf<Multiple>, details: ChangeDetails) => void;
}
