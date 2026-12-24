import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/inline-edit";
import type { ComponentPropsWithRef } from "react";

type InlineEditSpecProps = SpecProps<typeof spec>;

export interface InlineEditProps
  extends
    InlineEditSpecProps,
    Omit<ComponentPropsWithRef<"span">, keyof InlineEditSpecProps | "children" | "defaultValue"> {
  label: string;
  placeholder?: string;
  required?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  validate?: (value: string) => string | undefined;
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean, details: ChangeDetails) => void;
}
