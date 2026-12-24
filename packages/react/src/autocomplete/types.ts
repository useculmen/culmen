import type { ChangeDetails, Choices, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/autocomplete";
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import type { FieldText } from "../field/types.ts";

type AutocompleteSpecProps = SpecProps<typeof spec>;

export type AutocompleteSize = NonNullable<AutocompleteSpecProps["size"]>;

export interface AutocompleteProps
  extends
    AutocompleteSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof AutocompleteSpecProps
      | "name"
      | "value"
      | "defaultValue"
      | "children"
      | "style"
      | "autoComplete"
      | "readOnly"
    > {
  style?: CSSProperties;
  items?: Choices;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  search?: (text: string, options: { signal: AbortSignal }) => Promise<Choices>;
  empty?: ReactNode;
}
