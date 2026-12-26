import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-field";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type TextFieldSpecProps = SpecProps<typeof spec>;

export type TextFieldSize = NonNullable<TextFieldSpecProps["size"]>;

export interface TextFieldProps
  extends
    TextFieldSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      keyof TextFieldSpecProps | "value" | "defaultValue" | "children"
    > {
  value?: string;
  defaultValue?: string;
  groups?: number | readonly number[];
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
