import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import type { PivotField, PivotLayout, PivotSource } from "@culmen/core/engines/pivot";
import type { FilterRule } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/pivot-table";
import type { ComponentPropsWithRef, ReactNode } from "react";

type PivotTableSpecProps = SpecProps<typeof spec>;

export interface PivotTableProps
  extends
    PivotTableSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof PivotTableSpecProps | "children"> {
  "aria-label": string;
  source: PivotSource;
  fields: readonly PivotField[];
  layout?: PivotLayout | undefined;
  defaultLayout?: PivotLayout | undefined;
  filters?: readonly FilterRule[] | undefined;
  sort?: DataTableSort | null | undefined;
  defaultSort?: DataTableSort | null | undefined;
  collapsedGroups?: readonly string[] | undefined;
  defaultCollapsedGroups?: readonly string[] | undefined;
  empty?: ReactNode;
  onLayoutChange?: ((layout: PivotLayout, details: ChangeDetails) => void) | undefined;
  onSortChange?: ((sort: DataTableSort | null, details: ChangeDetails) => void) | undefined;
  onCollapsedGroupsChange?: ((keys: readonly string[], details: ChangeDetails) => void) | undefined;
  className?: string | undefined;
}
