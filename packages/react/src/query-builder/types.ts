import type { ChangeDetails } from "@culmen/core";
import type { FilterField, FilterGroup } from "@culmen/core/filter";
import type { ComponentPropsWithRef } from "react";

export interface QueryBuilderProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "defaultValue"
> {
  fields: readonly FilterField[];
  value?: FilterGroup;
  defaultValue?: FilterGroup;
  onValueChange?: (value: FilterGroup, details: ChangeDetails) => void;
  maxLevels?: number;
}
