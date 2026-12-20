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
  functionalUpdate,
  type ColumnDef,
  type Header,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type SortingState,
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

export interface DataTableState {
  sort?: DataTableSort | null | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
  selection?: readonly string[] | undefined;
}

export interface DataTableOptions {
  defaultSort?: DataTableSort | null | undefined;
  defaultPage?: number | undefined;
  defaultPageSize?: number | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSortChange?: (sort: DataTableSort | null) => void;
  onSelectionChange?: (ids: string[]) => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

const toSorting = (sort: DataTableSort | null | undefined): SortingState =>
  sort ? [{ id: sort.key, desc: sort.direction === "descending" }] : [];

const toSort = ([first]: SortingState): DataTableSort | null =>
  first ? { key: first.id, direction: first.desc ? "descending" : "ascending" } : null;

const sameSort = (a: DataTableSort | null, b: DataTableSort | null) =>
  a?.key === b?.key && a?.direction === b?.direction;

const toRowSelection = (ids: readonly string[]): RowSelectionState =>
  Object.fromEntries(ids.map((id) => [id, true]));

const selectedIds = (selection: RowSelectionState) =>
  Object.keys(selection).filter((id) => selection[id]);

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export const ariaSort = (sorted: false | "asc" | "desc") =>
  sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none";

export function currentSort<T extends object>(table: DataTable<T>): DataTableSort | null {
  return toSort(table.atoms.sorting.get());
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

export function createDataTable<T extends object>(options: DataTableOptions) {
  let controlled: DataTableState = {};
  const table: DataTable<T> = constructTable({
    features: dataTableFeatures,
    columns: [] as ColumnDef<Features, T, unknown>[],
    data: [] as T[],
    enableMultiSort: false,
    sortDescFirst: false,
    autoResetPageIndex: false,
    initialState: {
      sorting: toSorting(options.defaultSort),
      pagination: {
        pageIndex: (options.defaultPage ?? 1) - 1,
        pageSize: options.defaultPageSize ?? 10,
      },
      rowSelection: toRowSelection(options.defaultSelection ?? []),
    },
    onSortingChange: (updater) =>
      requestSorting(functionalUpdate(updater, table.atoms.sorting.get())),
    onPaginationChange: (updater) =>
      requestPagination(functionalUpdate(updater, table.atoms.pagination.get())),
    onRowSelectionChange: (updater) =>
      requestRowSelection(functionalUpdate(updater, table.atoms.rowSelection.get())),
  });

  function requestSorting(next: SortingState) {
    const sort = toSort(next);
    if (sameSort(currentSort(table), sort)) return;
    if (controlled.sort === undefined) table.baseAtoms.sorting.set(() => next);
    options.onSortChange?.(sort);
    if (!table.options.manualPagination)
      requestPagination({ ...table.atoms.pagination.get(), pageIndex: 0 });
  }

  function requestPagination(next: PaginationState) {
    const current = table.atoms.pagination.get();
    const shown = {
      pageIndex: controlled.page === undefined ? next.pageIndex : current.pageIndex,
      pageSize: controlled.pageSize === undefined ? next.pageSize : current.pageSize,
    };
    if (shown.pageIndex !== current.pageIndex || shown.pageSize !== current.pageSize)
      table.baseAtoms.pagination.set(() => shown);
    if (next.pageIndex !== current.pageIndex) options.onPageChange?.(next.pageIndex + 1);
    if (next.pageSize !== current.pageSize) options.onPageSizeChange?.(next.pageSize);
  }

  function requestRowSelection(next: RowSelectionState) {
    const ids = selectedIds(next);
    if (sameIds(selectedIds(table.atoms.rowSelection.get()), ids)) return;
    if (controlled.selection === undefined) table.baseAtoms.rowSelection.set(() => next);
    options.onSelectionChange?.(ids);
  }

  function control(state: DataTableState) {
    controlled = state;
    const { sort, selection } = state;
    if (sort !== undefined && !sameSort(currentSort(table), sort))
      table.baseAtoms.sorting.set(() => toSorting(sort));
    if (selection !== undefined && !sameIds(selectedIds(table.atoms.rowSelection.get()), selection))
      table.baseAtoms.rowSelection.set(() => toRowSelection(selection));
    const current = table.atoms.pagination.get();
    const pageIndex = state.page === undefined ? current.pageIndex : state.page - 1;
    const pageSize = state.pageSize ?? current.pageSize;
    if (pageIndex !== current.pageIndex || pageSize !== current.pageSize)
      table.baseAtoms.pagination.set(() => ({ pageIndex, pageSize }));
  }

  function update(source: DataTableSource<T>) {
    const previous = table.options.data;
    table.setOptions((current) => {
      const next = {
        ...current,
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
    if (
      source.data !== previous &&
      previous.length > 0 &&
      !table.options.manualPagination &&
      controlled.page === undefined
    )
      requestPagination({ ...table.atoms.pagination.get(), pageIndex: 0 });
  }

  return { table, control, update };
}
