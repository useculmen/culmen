import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-area";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type TextAreaSpecProps = SpecProps<typeof spec>;

export type TextAreaSize = NonNullable<TextAreaSpecProps["size"]>;

export interface TextAreaProps
  extends
    TextAreaSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"textarea">,
      keyof TextAreaSpecProps | "value" | "defaultValue" | "children"
    > {
  value?: string;
  defaultValue?: string;
  characterLimit?: number;
  submitShortcut?: "mod+enter" | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}
