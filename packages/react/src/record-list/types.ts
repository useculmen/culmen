import type { ChangeDetails } from "@culmen/core";
import type { RowSource } from "@culmen/core/engines/grid";
import type { RecordAction, RecordView, SavedRecordView } from "@culmen/core/engines/records";
import type { FilterField } from "@culmen/core/filter";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { DataGridColumnProps, DataGridProps } from "../data-grid/types.ts";
import type { DataTableColumnProps, DataTableProps } from "../data-table/types.ts";

export interface RecordListAction extends RecordAction {
  icon?: IconSource;
}

export type BoundTableProps<T extends object> = Pick<
  DataTableProps<T>,
  "bulkActions" | "getRowId"
> &
  Required<
    Pick<
      DataTableProps<T>,
      | "caption"
      | "data"
      | "columns"
      | "filters"
      | "groupBy"
      | "sort"
      | "page"
      | "pageSize"
      | "manual"
      | "rowCount"
      | "loading"
      | "hiddenColumns"
      | "columnOrder"
      | "columnWidths"
      | "selectable"
      | "selectAllRows"
      | "selection"
      | "allRowsSelected"
      | "onSortChange"
      | "onPageChange"
      | "onPageSizeChange"
      | "onHiddenColumnsChange"
      | "onColumnOrderChange"
      | "onColumnWidthsChange"
      | "onSelectionChange"
      | "onAllRowsSelectedChange"
    >
  >;

export type BoundGridProps<T extends object> = Required<
  Pick<
    DataGridProps<T>,
    | "aria-label"
    | "source"
    | "columns"
    | "filters"
    | "groupBy"
    | "sort"
    | "columnOrder"
    | "columnWidths"
    | "empty"
    | "onSortChange"
    | "onColumnOrderChange"
    | "onColumnWidthsChange"
  >
>;

export interface RecordListShared {
  label: string;
  views?: readonly SavedRecordView[] | undefined;
  onViewsChange?: ((views: SavedRecordView[], details: ChangeDetails) => void) | undefined;
  view?: RecordView | undefined;
  defaultView?: RecordView | undefined;
  onViewChange?: ((view: RecordView, details: ChangeDetails) => void) | undefined;
  fields?: readonly FilterField[] | undefined;
  searchKeys?: readonly string[] | undefined;
  groupings?: readonly string[] | undefined;
  empty?: ReactNode;
  className?: string | undefined;
}

type RootAttributes = Omit<ComponentPropsWithRef<"div">, "children" | "className">;

export interface RecordListTableOptions<T extends object> extends RecordListShared {
  grid?: false;
  columns: readonly DataTableColumnProps<T>[];
  getRowId: (row: T) => string;
  rows?: readonly T[] | undefined;
  source?: RowSource<T> | undefined;
  loading?: boolean | undefined;
  loadFailed?: boolean | undefined;
  outdated?: boolean | undefined;
  onRetry?: (() => void) | undefined;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: ((ids: string[], details: ChangeDetails) => void) | undefined;
  actions?: readonly RecordListAction[] | undefined;
  children: (table: BoundTableProps<T>) => ReactNode;
}

export interface RecordListTableProps<T extends object>
  extends RootAttributes, RecordListTableOptions<T> {}

export interface RecordListGridProps<T extends object> extends RootAttributes, RecordListShared {
  grid: true;
  columns: readonly DataGridColumnProps<T>[];
  source: RowSource<T>;
  children: (grid: BoundGridProps<T>) => ReactNode;
}

export type RecordListProps<T extends object> = RecordListTableProps<T> | RecordListGridProps<T>;
