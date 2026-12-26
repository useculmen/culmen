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
  type RowModel,
  type RowSelectionState,
  type RowData,
  type SortingState,
  type Table,
  type TableFeatures,
} from "@tanstack/table-core";
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings";
import { createChange, type ChangeDetails } from "./change.ts";
import type { ExportRequest, ExportValue } from "./engines/export/index.ts";
import { matchesFilters, type FilterFieldType, type FilterRule } from "./filter.ts";

type GroupOf = (row: object) => string;

const groupRows = <R extends { original: object }>(rows: readonly R[], groupOf: GroupOf) => {
  const groups = new Map<string, R[]>();
  for (const row of rows) {
    const key = groupOf(row.original);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return groups;
};

const createGroupedRowModel =
  () =>
  <F extends TableFeatures, T extends RowData>(table: Table<F, T>): (() => RowModel<F, T>) => {
    const sorted = createSortedRowModel<F, T>()(table);
    let from: RowModel<F, T> | undefined;
    let by: GroupOf | null | undefined;
    let grouped: RowModel<F, T> | undefined;
    return () => {
      const model = sorted();
      const groupOf = (table.options.meta as TableMeta | undefined)?.groupOf;
      if (!groupOf) return model;
      if (grouped && from === model && by === groupOf) return grouped;
      const order = [
        ...groupRows(table.getPreSortedRowModel().rows as { original: object }[], groupOf).keys(),
      ];
      const groups = groupRows(model.rows as (Row<F, T> & { original: object })[], groupOf);
      from = model;
      by = groupOf;
      grouped = { ...model, rows: order.flatMap((key) => groups.get(key) ?? []) };
      return grouped;
    };
  };

interface TableMeta {
  groupOf: GroupOf | null;
  isPlace: ((row: object) => boolean) | null;
}

export const dataTableFeatures = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  rowSortingFeature,
  rowSelectionFeature,
  rowPaginationFeature,
  sortedRowModel: createGroupedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  tableMeta: {} as TableMeta,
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
  type?: FilterFieldType;
  sortable?: boolean;
  hideable?: boolean;
  align?: "start" | "end";
  nowrap?: boolean;
  width?: number;
  minWidth?: number;
  resizable?: boolean;
  movable?: boolean;
  essential?: boolean;
  value?: (row: T) => unknown;
  exportValue?: false | ((row: T) => ExportValue);
}

export type SubRowsOf<T extends object> = (row: T) => readonly T[] | undefined;

export interface DataTableSource<T extends object> {
  data: readonly T[];
  origin?: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowId: (row: T, index: number) => string;
  getSubRows?: SubRowsOf<T>;
  hasRowIds?: boolean;
  selectable?: boolean;
  manual?: boolean;
  rowCount?: number;
  filters?: readonly FilterRule[];
  groupBy?: string | null;
}

export interface DataTableExportSource<T extends object> {
  rows: readonly DataTableRow<T>[];
  groupOf: ((row: object) => string) | null;
  source: DataTableSource<T>;
  valueOf: typeof columnValue;
}

export interface DataTableGroup<T extends object> {
  key: string;
  count: number | null;
  rows: DataTableRow<T>[];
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
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onSelectionChange?: (ids: string[], details: ChangeDetails) => void;
  onPaginationChange?: (
    asked: { page?: number; pageSize?: number },
    details: ChangeDetails,
  ) => void;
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

const sameIds = (a: readonly string[], b: readonly string[]) => {
  if (a === b) return true;
  const known = new Set(b);
  return a.length === b.length && a.every((id) => known.has(id));
};

export const ariaSort = (sorted: false | "asc" | "desc") =>
  sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none";

export function currentSort<T extends object>(table: DataTable<T>): DataTableSort | null {
  return toSort(table.atoms.sorting.get());
}

export const setSort = <T extends object>(table: DataTable<T>, sort: DataTableSort | null) =>
  table.setSorting(toSorting(sort));

const sortValue = ({ key, direction }: DataTableSort) => `${direction} ${key}`;

export const sortOfValue = (value: string): DataTableSort | null => {
  const [direction] = value.split(" ", 1);
  return direction
    ? { key: value.slice(direction.length + 1), direction: direction as SortDirection }
    : null;
};

export const sortChoices = (
  columns: readonly { key: string; header: string; sortable?: boolean }[],
  shown: readonly { key: string }[],
  sort: DataTableSort | null,
) => {
  const keys = new Set(shown.map(({ key }) => key));
  const offered = columns.filter(
    ({ key, sortable }) => key === sort?.key || (sortable && keys.has(key)),
  );
  return {
    value: sort && offered.some(({ key }) => key === sort.key) ? sortValue(sort) : "",
    choices: offered.flatMap(({ key, header }) =>
      (["ascending", "descending"] as const).map((direction) => ({
        value: sortValue({ key, direction }),
        label: `dataTable.${direction}` as const,
        column: header,
      })),
    ),
  };
};

export const sortAnnouncement = (header: string, sort: DataTableSort | null) =>
  sort ? `Sorted by ${header}, ${sort.direction}` : "Sort removed";

export const pageAnnouncement = (page: number, pages: number) => `Page ${page} of ${pages}`;

export const pageSizeAnnouncement = (size: number) => `Showing ${size} rows per page`;

export const columnValue = <T extends object>(
  row: T,
  key: string,
  column: DataTableColumn<T> | undefined,
): unknown => (column?.value ? column.value(row) : (row as Record<string, unknown>)[key]);

export function pageGroups<T extends object>(table: DataTable<T>): DataTableGroup<T>[] {
  const rows = table.getRowModel().rows;
  const groupOf = table.options.meta?.groupOf;
  if (!groupOf || rows.length === 0) return [{ key: "", count: null, rows }];
  const all = table.options.manualPagination
    ? null
    : groupRows(table.getPrePaginatedRowModel().rows, groupOf);
  return [...groupRows(rows, groupOf)].map(([key, members]) => ({
    key,
    count: all?.get(key)?.length ?? null,
    rows: members,
  }));
}

export const openRows = <T extends object>(
  rows: readonly DataTableRow<T>[],
  expanded: ReadonlySet<string>,
): DataTableRow<T>[] =>
  rows.flatMap((row) => (expanded.has(row.id) ? [row, ...openRows(row.subRows, expanded)] : [row]));

export const branchIds = <T extends object>(row: DataTableRow<T>): string[] =>
  [...row.getParentRows(), row, ...row.getLeafRows()].map(({ id }) => id);

export const selectableRows = <T extends object>(table: DataTable<T>) =>
  table.getCoreRowModel().flatRows.filter((row) => row.getCanSelect());

export const countedRows = <T extends object>(table: DataTable<T>): readonly T[] => {
  const isPlace = table.options.meta?.isPlace;
  if (!isPlace) return table.options.data;
  const counted = (rows: readonly DataTableRow<T>[]): T[] =>
    rows.flatMap(({ original, subRows }) => (isPlace(original) ? counted(subRows) : [original]));
  return counted(table.getCoreRowModel().rows);
};

export const isRowChecked = <T extends object>(row: DataTableRow<T>): boolean | "mixed" => {
  const canSelect = row.getCanSelect();
  if (canSelect && row.getIsSelected()) return true;
  if (row.getIsAllSubRowsSelected()) return canSelect ? "mixed" : true;
  return row.getIsSomeSelected() ? "mixed" : false;
};

export const checkRow = <T extends object>(row: DataTableRow<T>, checked: boolean) =>
  row.toggleSelected(checked, { deselectParents: true });

export const rowTotal = <T extends object>(table: DataTable<T>, rowCount: number | undefined) => {
  const { rows, flatRows } = table.getCoreRowModel();
  if (flatRows.length === rows.length) return rowCount ?? rows.length;
  return (
    (rowCount === undefined ? 0 : rowCount - rows.length) +
    (table.options.enableRowSelection ? selectableRows(table).length : flatRows.length)
  );
};

export const toggleColumn = (hidden: readonly string[], key: string, shown: boolean): string[] => {
  const others = hidden.filter((entry) => entry !== key);
  return shown ? others : [...others, key];
};

export const toggleExpanded = (expanded: readonly string[], id: string, open: boolean): string[] =>
  toggleColumn(expanded, id, !open);

export const dataTableRequest = <T extends object>(
  { format, rows, name }: Pick<ExportRequest, "format" | "rows" | "name">,
  shown: {
    columns: readonly DataTableColumn<T>[];
    sort: DataTableSort | null;
    filters: readonly FilterRule[] | undefined;
    groupBy: string | null | undefined;
    ids: readonly string[];
    isEveryRow: boolean;
  },
): ExportRequest => {
  const isEvery = rows === "all" || shown.isEveryRow;
  return {
    format,
    rows: isEvery ? "all" : "selected",
    name,
    columns: shown.columns.flatMap(({ key, exportValue }) => (exportValue === false ? [] : [key])),
    sorts: shown.sort ? [shown.sort] : [],
    filters: shown.filters ?? [],
    groupBy: shown.groupBy ?? null,
    selection: isEvery ? [] : shown.ids,
  };
};

export interface DataTableControl<T extends object> {
  table: DataTable<T>;
  control: (state: DataTableState) => void;
  update: (source: DataTableSource<T>) => void;
  change: (details: ChangeDetails, run: () => void) => void;
  selected: () => { ids: string[]; hidden: number };
  exportSource: (rows: ExportRequest["rows"]) => DataTableExportSource<T>;
}

const columnDefs = <T extends object>(columns: readonly DataTableColumn<T>[]) =>
  columns.map((column): ColumnDef<Features, T, unknown> => ({
    id: column.key,
    header: column.header,
    accessorFn: (row: T) => columnValue(row, column.key, column),
    enableSorting: column.sortable ?? false,
    sortUndefined: "last",
  }));

export function createDataTable<T extends object>(options: DataTableOptions): DataTableControl<T> {
  let controlled: DataTableState = {};
  let applied: DataTableSource<T> | undefined;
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

  let cause: ChangeDetails | undefined;

  function change(details: ChangeDetails, run: () => void) {
    const outer = cause;
    cause = details;
    try {
      run();
    } finally {
      cause = outer;
    }
  }

  function requestSorting(next: SortingState) {
    const sort = toSort(next);
    if (sameSort(currentSort(table), sort)) return;
    const details = cause ?? createChange("data-change");
    options.onSortChange?.(sort, details);
    if (details.canceled) return;
    if (controlled.sort === undefined) table.baseAtoms.sorting.set(() => next);
    if (!table.options.manualPagination)
      requestPagination({ ...table.atoms.pagination.get(), pageIndex: 0 });
  }

  function requestPagination(next: PaginationState) {
    const { pageIndex, pageSize } = table.atoms.pagination.get();
    const asked = {
      ...(next.pageIndex === pageIndex ? {} : { page: next.pageIndex + 1 }),
      ...(next.pageSize === pageSize ? {} : { pageSize: next.pageSize }),
    };
    if (Object.keys(asked).length === 0) return;
    const details = cause ?? createChange("data-change");
    options.onPaginationChange?.(asked, details);
    if (details.canceled) return;
    table.baseAtoms.pagination.set((shown) => ({
      pageIndex: controlled.page === undefined ? next.pageIndex : shown.pageIndex,
      pageSize: controlled.pageSize === undefined ? next.pageSize : shown.pageSize,
    }));
  }

  function idOf(source: DataTableSource<T>, row: T, index: number, parentId?: string) {
    return parentId === undefined || source.hasRowIds
      ? source.getRowId(row, index)
      : `${parentId}.${index}`;
  }

  function everyId(source: DataTableSource<T>) {
    const ids = new Set<string>();
    const add = (rows: readonly T[], parentId?: string) => {
      for (const [index, row] of rows.entries()) {
        const id = idOf(source, row, index, parentId);
        ids.add(id);
        add(source.getSubRows?.(row) ?? [], id);
      }
    };
    add(source.data);
    return ids;
  }

  function presentIds(ids: string[]) {
    if (ids.length === 0 || !applied || applied.manual || controlled.selection !== undefined)
      return ids;
    const known = everyId(applied);
    return ids.filter((id) => known.has(id));
  }

  function requestRowSelection(next: RowSelectionState) {
    const ids = presentIds(selectedIds(next));
    if (sameIds(selectedIds(table.atoms.rowSelection.get()), ids)) return;
    const details = cause ?? createChange("data-change");
    options.onSelectionChange?.(ids, details);
    if (details.canceled) return;
    if (controlled.selection === undefined)
      table.baseAtoms.rowSelection.set(() => toRowSelection(ids));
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

  function holdsPage(
    { data, getRowId, hasRowIds }: DataTableSource<T>,
    shown: readonly string[],
    previousCount: number,
  ) {
    if (!hasRowIds || shown.length === 0) return false;
    const known = new Set(data.map(getRowId));
    const gone = shown.filter((id) => !known.has(id)).length;
    return gone * 2 <= shown.length || previousCount - data.length === gone;
  }

  function update(source: DataTableSource<T>) {
    const previous = applied;
    const isOtherData =
      previous !== undefined &&
      (source.origin ?? source.data) !== (previous.origin ?? previous.data);
    const shown =
      isOtherData && !source.manual ? table.getRowModel().rows.map((row) => row.id) : [];
    applied = source;
    const read = (row: T, key: string) =>
      columnValue(
        row,
        key,
        source.columns.find((column) => column.key === key),
      );
    const { filters = [], groupBy, getSubRows } = source;
    const isFiltered = !source.manual && filters.length > 0;
    const matches = (row: T) => matchesFilters((key) => read(row, key), filters);
    const holdsMatch = (row: T): boolean =>
      matches(row) || (getSubRows?.(row)?.some(holdsMatch) ?? false);
    const matching = (rows: readonly T[]) => (isFiltered ? rows.filter(holdsMatch) : rows) as T[];
    const isPlace = isFiltered && getSubRows ? (row: object) => !matches(row as T) : null;
    const isSelectable = source.selectable ?? false;
    const isSwitched =
      previous !== undefined && Boolean(previous.getSubRows) !== Boolean(getSubRows);
    table.setOptions((current) => {
      const next = {
        ...current,
        data: isSwitched ? [...matching(source.data)] : matching(source.data),
        columns: columnDefs(source.columns),
        getRowId: (row: T, index: number, parent?: DataTableRow<T>) =>
          idOf(source, row, index, parent?.id),
        meta: {
          groupOf: groupBy ? (row: object) => String(read(row as T, groupBy) ?? "") : null,
          isPlace,
        },
        getSubRows: (row: T) => matching(getSubRows?.(row) ?? []),
        enableRowSelection:
          isSelectable && isPlace
            ? ({ original }: DataTableRow<T>) => !isPlace(original)
            : isSelectable,
        manualSorting: source.manual ?? false,
        manualPagination: source.manual ?? false,
      };
      if (source.rowCount === undefined) delete next.rowCount;
      else next.rowCount = source.rowCount;
      return next;
    });
    if (previous === undefined || table.options.manualPagination) return;
    const isNew =
      previous.data.length > 0 &&
      ((isOtherData && !holdsPage(source, shown, previous.data.length)) ||
        source.filters !== previous.filters ||
        source.groupBy !== previous.groupBy);
    const current = table.atoms.pagination.get();
    const lastPage = Math.max(table.getPageCount() - 1, 0);
    const pastEnd = source.data.length > 0 && current.pageIndex > lastPage;
    if (isNew && (controlled.page === undefined || pastEnd))
      requestPagination({ ...current, pageIndex: 0 });
    else if (pastEnd) requestPagination({ ...current, pageIndex: lastPage });
  }

  function selected(): { ids: string[]; hidden: number } {
    const ids = presentIds(selectedIds(table.atoms.rowSelection.get()));
    if (applied?.manual) return { ids, hidden: 0 };
    const shown = table.getCoreRowModel().rowsById;
    return {
      ids,
      hidden: ids.filter((id) => !shown[id] || (applied?.selectable && !shown[id].getCanSelect()))
        .length,
    };
  }

  function exportSource(rows: ExportRequest["rows"]): DataTableExportSource<T> {
    const source = applied!;
    if (rows === "selected" && !source.manual && source.filters?.length) {
      const whole = createDataTable<T>({ defaultSort: currentSort(table) });
      whole.update({ ...source, filters: [] });
      return whole.exportSource("all");
    }
    return {
      rows: table.getPrePaginatedRowModel().rows,
      groupOf: table.options.meta?.groupOf ?? null,
      source,
      valueOf: columnValue,
    };
  }

  return { table, control, update, change, selected, exportSource };
}
