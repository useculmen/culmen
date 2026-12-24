import type { ChangeDetails } from "@culmen/core";
import type { FilterField, GridFilter } from "@culmen/core/filter";
import type { ComponentPropsWithRef } from "react";

export interface FilterBarProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  fields: readonly FilterField[];
  filters?: readonly GridFilter[] | undefined;
  defaultFilters?: readonly GridFilter[] | undefined;
  onFiltersChange?: ((filters: GridFilter[], details: ChangeDetails) => void) | undefined;
  resultCount?: number | undefined;
}
