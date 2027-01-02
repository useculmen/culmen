import type { ChangeDetails, Choice, Choices, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/combobox";
import type { ComboboxInput } from "@ui-sdk/react/combobox";
import type { ComponentProps, ReactNode } from "react";
import type { FieldText } from "../field/types.ts";

type ComboboxSpecProps = SpecProps<typeof spec>;

export type ComboboxSize = NonNullable<ComboboxSpecProps["size"]>;

export type ComboboxItemData = Choice;

type ComboboxCreated = string | Choice | void;

export type ComboboxValue<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string | null;

export interface ComboboxProps<Multiple extends boolean = false>
  extends
    ComboboxSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof ComboboxInput>,
      keyof ComboboxSpecProps | "name" | "className" | "render" | "multiple"
    > {
  className?: string | undefined;
  items: Choices;
  name?: string;
  multiple?: Multiple;
  value?: ComboboxValue<Multiple>;
  defaultValue?: ComboboxValue<Multiple>;
  onValueChange?: (value: ComboboxValue<Multiple>, details: ChangeDetails) => void;
  search?: (text: string, options: { signal: AbortSignal }) => Promise<Choices>;
  onCreate?: (text: string) => ComboboxCreated | Promise<ComboboxCreated>;
  empty?: ReactNode;
  triggerLabel?: string;
}
