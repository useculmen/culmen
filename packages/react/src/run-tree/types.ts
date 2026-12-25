import type { ChangeDetails, RunRow } from "@culmen/core";
import type { TreeRootProps } from "../tree/types.ts";

export interface RunTreeProps extends Omit<
  TreeRootProps,
  | "accepts"
  | "activation"
  | "checkable"
  | "checked"
  | "checkStrategy"
  | "children"
  | "defaultChecked"
  | "defaultItems"
  | "expandOnPress"
  | "items"
  | "loadChildren"
  | "mode"
  | "onCheckedChange"
  | "onExpandedChange"
  | "onItemsChange"
  | "onValueChange"
  | "paths"
  | "renderLabel"
> {
  items: readonly RunRow[];
  onValueChange?: ((value: string | null, details: ChangeDetails) => void) | undefined;
  onExpandedChange?: ((expanded: string[], details: ChangeDetails) => void) | undefined;
}
