import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tree-select";
import type { PopoverTrigger } from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";
import type { FieldText } from "../field/types.ts";
import type { TreeItemData } from "../tree/types.ts";

type TreeSelectSpecProps = SpecProps<typeof spec>;

export type TreeSelectSize = NonNullable<TreeSelectSpecProps["size"]>;

export type TreeSelectItemData = TreeItemData;

export type TreeSelectValueOf<Multiple extends boolean> = Multiple extends true
  ? string[]
  : string | null;

export interface TreeSelectProps<Multiple extends boolean = false>
  extends
    TreeSelectSpecProps,
    FieldText,
    Omit<
      ComponentProps<typeof PopoverTrigger>,
      | keyof TreeSelectSpecProps
      | "value"
      | "defaultValue"
      | "children"
      | "className"
      | "controller"
      | "focusableWhenDisabled"
      | "name"
      | "payload"
      | "render"
      | "shortcut"
      | "type"
    > {
  className?: string | undefined;
  items: readonly TreeSelectItemData[];
  placeholder?: string;
  name?: string;
  multiple?: Multiple;
  clearable?: boolean;
  value?: TreeSelectValueOf<Multiple>;
  defaultValue?: TreeSelectValueOf<Multiple>;
  onValueChange?: (value: TreeSelectValueOf<Multiple>, details: ChangeDetails) => void;
  defaultExpanded?: readonly string[];
  defaultOpen?: boolean;
}
