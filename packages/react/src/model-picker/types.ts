import type { ChangeDetails, Model, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/model-picker";
import type { ComponentPropsWithRef } from "react";

type ModelPickerSpecProps = SpecProps<typeof spec>;

export type ModelPickerSize = NonNullable<ModelPickerSpecProps["size"]>;

export type ChosenModels<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string | null;

export interface ModelPickerProps<Multiple extends boolean = false>
  extends
    ModelPickerSpecProps,
    Omit<
      ComponentPropsWithRef<"button">,
      | keyof ModelPickerSpecProps
      | "children"
      | "type"
      | "value"
      | "defaultValue"
      | "name"
      | "aria-label"
    > {
  "aria-label"?: string | undefined;
  models: readonly Model[];
  multiple?: Multiple | undefined;
  value?: ChosenModels<Multiple> | undefined;
  defaultValue?: ChosenModels<Multiple> | undefined;
  onValueChange?: ((value: ChosenModels<Multiple>, details: ChangeDetails) => void) | undefined;
}

export interface ModelListProps {
  anchor: HTMLElement;
  label: string;
  models: readonly Model[];
  chosen: readonly string[];
  multiple: boolean;
  open: boolean;
  onClose: () => void;
  onPick: (values: string[], details: ChangeDetails) => void;
}
