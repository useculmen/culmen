import type { ChangeDetails, ReferenceProps, SpecProps } from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import type { CellChange, GridColumn, GridPlace, RowSource } from "@culmen/core/engines/grid";
import type { StagedChanges } from "@culmen/core/engines/operate";
import type { ExportFormat, ExportRequest } from "@culmen/core/engines/export";
import type { FilterRule } from "@culmen/core/filter";
import type { SharedPeople } from "@culmen/core/engines/together";
import type spec from "@culmen/core/specs/data-grid";
import type { UrlLink } from "@culmen/core/url-state";
import type { ComponentPropsWithRef, ReactNode } from "react";

type DataGridSpecProps = SpecProps<typeof spec>;

export type { GridPlace };

export interface DataGridColumnProps<T extends object> extends GridColumn<T> {
  cell?: (value: unknown, row: T) => ReactNode;
  href?: (row: T) => string | UrlLink | undefined;
}

export interface DataGridProps<T extends object>
  extends
    DataGridSpecProps,
    ReferenceProps,
    Omit<ComponentPropsWithRef<"div">, keyof DataGridSpecProps | "children"> {
  "aria-label": string;
  source: RowSource<T>;
  columns: readonly DataGridColumnProps<T>[];
  sort?: DataTableSort | null | undefined;
  defaultSort?: DataTableSort | null | undefined;
  columnOrder?: readonly string[] | undefined;
  defaultColumnOrder?: readonly string[] | undefined;
  columnWidths?: Readonly<Record<string, number>> | undefined;
  defaultColumnWidths?: Readonly<Record<string, number>> | undefined;
  filters?: readonly FilterRule[] | undefined;
  defaultFilters?: readonly FilterRule[] | undefined;
  groupBy?: string | null | undefined;
  collapsedGroups?: readonly string[] | undefined;
  defaultCollapsedGroups?: readonly string[] | undefined;
  people?: SharedPeople<GridPlace> | undefined;
  staged?: StagedChanges | undefined;
  isOutline?: boolean | undefined;
  empty?: ReactNode;
  toolbar?: ReactNode;
  exportFormats?: readonly ExportFormat[] | undefined;
  exportName?: string | undefined;
  exportLimit?: number | undefined;
  onSortChange?: ((sort: DataTableSort | null, details: ChangeDetails) => void) | undefined;
  onColumnOrderChange?: ((order: string[], details: ChangeDetails) => void) | undefined;
  onColumnWidthsChange?:
    | ((widths: Record<string, number>, details: ChangeDetails) => void)
    | undefined;
  onCollapsedGroupsChange?: ((keys: readonly string[], details: ChangeDetails) => void) | undefined;
  onCellsChange?: ((changes: readonly CellChange[], details: ChangeDetails) => void) | undefined;
  onExport?: ((request: ExportRequest, details: ChangeDetails) => void) | undefined;
  className?: string | undefined;
}
