import {
  constructTable,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type Header,
  type Row,
  type Table,
} from "@tanstack/table-core";
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings";

export const dataTableFeatures = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  rowSortingFeature,
  rowSelectionFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

type Features = typeof dataTableFeatures;

export type DataTable<T extends object> = Table<Features, T>;
export type DataTableRow<T extends object> = Row<Features, T>;
export type DataTableHeader<T extends object> = Header<Features, T, unknown>;

export type SortDirection = "ascending" | "descending";

export interface DataTableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTableColumn<T extends object> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: "start" | "end";
  value?: (row: T) => unknown;
}

export interface DataTableSource<T extends object> {
  data: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowId: (row: T, index: number) => string;
  selectable?: boolean;
  manual?: boolean;
  rowCount?: number;
}

export interface DataTableOptions {
  defaultPageSize?: number;
  defaultSort?: DataTableSort;
  onSortChange?: (sort: DataTableSort | null) => void;
  onSelectionChange?: (ids: string[]) => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

const toSorting = (sort: DataTableSort | undefined) =>
  sort ? [{ id: sort.key, desc: sort.direction === "descending" }] : [];

export const ariaSort = (sorted: false | "asc" | "desc") =>
  sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none";

export function currentSort<T extends object>(table: DataTable<T>): DataTableSort | null {
  const [first] = table.atoms.sorting.get();
  return first ? { key: first.id, direction: first.desc ? "descending" : "ascending" } : null;
}

export const sortAnnouncement = (header: string, sort: DataTableSort | null) =>
  sort ? `Sorted by ${header}, ${sort.direction}` : "Sort removed";

export const pageAnnouncement = (page: number, pages: number) => `Page ${page} of ${pages}`;

export const pageSizeAnnouncement = (size: number) => `Showing ${size} rows per page`;

const columnDefs = <T extends object>(columns: readonly DataTableColumn<T>[]) =>
  columns.map((column): ColumnDef<Features, T, unknown> => ({
    id: column.key,
    header: column.header,
    accessorFn: column.value ?? ((row: T) => (row as Record<string, unknown>)[column.key]),
    enableSorting: column.sortable ?? false,
    sortUndefined: "last",
  }));

export function updateDataTable<T extends object>(table: DataTable<T>, source: DataTableSource<T>) {
  table.setOptions((options) => {
    const next = {
      ...options,
      data: source.data as T[],
      columns: columnDefs(source.columns),
      getRowId: source.getRowId,
      enableRowSelection: source.selectable ?? false,
      manualSorting: source.manual ?? false,
      manualPagination: source.manual ?? false,
    };
    if (source.rowCount === undefined) delete next.rowCount;
    else next.rowCount = source.rowCount;
    return next;
  });
}

export function createDataTable<T extends object>(options: DataTableOptions) {
  const table = constructTable({
    features: dataTableFeatures,
    columns: [] as ColumnDef<Features, T, unknown>[],
    data: [] as T[],
    enableMultiSort: false,
    sortDescFirst: false,
    initialState: {
      sorting: toSorting(options.defaultSort),
      pagination: { pageIndex: 0, pageSize: options.defaultPageSize ?? 10 },
    },
  });
  let last = table.store.state;
  const subscription = table.store.subscribe(() => {
    const next = table.store.state;
    if (next.sorting !== last.sorting) options.onSortChange?.(currentSort(table));
    if (next.rowSelection !== last.rowSelection)
      options.onSelectionChange?.(
        Object.keys(next.rowSelection).filter((id) => next.rowSelection[id]),
      );
    if (next.pagination.pageIndex !== last.pagination.pageIndex)
      options.onPageChange?.(next.pagination.pageIndex + 1);
    if (next.pagination.pageSize !== last.pagination.pageSize)
      options.onPageSizeChange?.(next.pagination.pageSize);
    last = next;
  });
  return { table, dispose: () => subscription.unsubscribe() };
}
