import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tags-input";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type TagsInputSpecProps = SpecProps<typeof spec>;

export type TagsInputSize = NonNullable<TagsInputSpecProps["size"]>;

export interface TagsInputProps
  extends
    TagsInputSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof TagsInputSpecProps
      | "value"
      | "defaultValue"
      | "children"
      | "max"
      | "name"
      | "type"
      | "onKeyDown"
      | "onInput"
      | "onPaste"
      | "onChange"
      | "onBlur"
    > {
  max?: number;
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}
