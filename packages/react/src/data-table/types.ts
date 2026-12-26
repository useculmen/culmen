import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { DataTableColumn, DataTableSort, SubRowsOf } from "@culmen/core/data-table";
import type { ExportFormat, ExportRequest, ExportRowsOf } from "@culmen/core/engines/export";
import type { FilterRule } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/data-table";
import type { ComponentPropsWithRef, ReactNode } from "react";

type DataTableSpecProps = SpecProps<typeof spec>;

export type DataTableDensity = NonNullable<DataTableSpecProps["density"]>;

export interface DataTableColumnProps<T extends object> extends DataTableColumn<T> {
  cell?: (row: T) => ReactNode;
  total?: (rows: readonly T[]) => ReactNode;
}

export interface DataTableOptions<T extends object> extends DataTableSpecProps {
  caption: string;
  data: readonly T[];
  columns: readonly DataTableColumnProps<T>[];
  getRowId?: ((row: T, index: number) => string) | undefined;
  getSubRows?: SubRowsOf<T> | undefined;
  sort?: DataTableSort | null | undefined;
  defaultSort?: DataTableSort | null | undefined;
  page?: number | undefined;
  defaultPage?: number | undefined;
  pageSize?: number | undefined;
  defaultPageSize?: number | undefined;
  pageSizes?: readonly number[] | undefined;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  manual?: boolean | undefined;
  rowCount?: number | undefined;
  totals?: Readonly<Record<string, ReactNode>> | undefined;
  filters?: readonly FilterRule[] | undefined;
  groupBy?: string | null | undefined;
  hiddenColumns?: readonly string[] | undefined;
  defaultHiddenColumns?: readonly string[] | undefined;
  columnChoice?: boolean | undefined;
  columnOrder?: readonly string[] | undefined;
  defaultColumnOrder?: readonly string[] | undefined;
  columnWidths?: Readonly<Record<string, number>> | undefined;
  defaultColumnWidths?: Readonly<Record<string, number>> | undefined;
  exportFormats?: readonly ExportFormat[] | undefined;
  exportName?: string | undefined;
  exportLimit?: number | undefined;
  onExport?: ((request: ExportRequest, details: ChangeDetails) => void) | undefined;
  exportRows?: ExportRowsOf<T> | undefined;
  toolbar?: ReactNode;
  bulkActions?: ((ids: readonly string[], allRows: boolean) => ReactNode) | undefined;
  allRowsSelected?: boolean | undefined;
  defaultAllRowsSelected?: boolean | undefined;
  onAllRowsSelectedChange?: ((all: boolean, details: ChangeDetails) => void) | undefined;
  empty?: ReactNode;
  rowLabel?: ((row: T) => string) | undefined;
  rowDetail?: ((row: T) => ReactNode) | undefined;
  rowExpandable?: ((row: T) => boolean) | undefined;
  expanded?: readonly string[] | undefined;
  defaultExpanded?: readonly string[] | undefined;
  onExpandedChange?: ((ids: string[], details: ChangeDetails) => void) | undefined;
  onSortChange?: ((sort: DataTableSort | null, details: ChangeDetails) => void) | undefined;
  onSelectionChange?: ((ids: string[], details: ChangeDetails) => void) | undefined;
  onPageChange?: ((page: number, details: ChangeDetails) => void) | undefined;
  onPageSizeChange?: ((size: number, details: ChangeDetails) => void) | undefined;
  onHiddenColumnsChange?: ((keys: string[], details: ChangeDetails) => void) | undefined;
  onColumnOrderChange?: ((order: string[], details: ChangeDetails) => void) | undefined;
  onColumnWidthsChange?:
    | ((widths: Record<string, number>, details: ChangeDetails) => void)
    | undefined;
}

export interface DataTableProps<T extends object>
  extends
    DataTableOptions<T>,
    Omit<ComponentPropsWithRef<"div">, keyof DataTableOptions<T> | "children"> {}
