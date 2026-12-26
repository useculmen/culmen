import {
  announce,
  createChange,
  keepEqual,
  type ChangeDetails,
  type Translate,
} from "@culmen/core";
import {
  branchIds,
  checkRow,
  countedRows,
  createDataTable,
  currentSort,
  dataTableRequest,
  pageAnnouncement,
  pageGroups,
  pageSizeAnnouncement,
  rowTotal,
  selectableRows,
  setSort,
  sortAnnouncement,
  toggleColumn,
  toggleExpanded,
  type DataTableGroup,
  type DataTableSort,
  type DataTableSource,
  type DataTableState,
} from "@culmen/core/data-table";
import type { ColumnWidths } from "@culmen/core/engines/columns";
import type { ExportFormat, ExportRequest, ExportTable } from "@culmen/core/engines/export";
import { flushSync } from "react-dom";
import type { DataTableColumnProps, DataTableProps } from "./types.ts";

const loadExport = () => import("@culmen/core/engines/export");

export interface OwnState {
  sort: DataTableSort | null;
  page: number;
  pageSize: number;
  selection: readonly string[];
  hidden: readonly string[];
  order: readonly string[] | undefined;
  widths: ColumnWidths;
  expanded: readonly string[];
  allRows: boolean;
  status: string;
}

export interface TableShown<T extends object> {
  props: DataTableProps<T>;
  source: DataTableSource<T>;
  askedPage: number | undefined;
  status: string;
  hidden: readonly string[];
  order: readonly string[] | undefined;
  widths: ColumnWidths;
  expanded: readonly string[];
  groups: DataTableGroup<T>[];
  sort: DataTableSort | null;
  page: number;
  pageSize: number;
  pageCount: number;
  ids: string[];
  notShown: number;
  rows: readonly T[];
  counted: readonly T[];
  total: number;
  isEveryRow: boolean;
  isPageSelected: boolean;
  isMixed: boolean;
  hasAllRows: boolean;
  offersAllRows: boolean;
}

const noWidths: ColumnWidths = {};

const placeOfRow = (_: object, index: number) => String(index);

const isEqual = (last: unknown, next: unknown) => Object.is(keepEqual(last, next), last);

const isEdit = <T extends object>(last: DataTableProps<T>, next: DataTableProps<T>) => {
  const idOf = next.getRowId ?? placeOfRow;
  return (
    last.data.length === next.data.length &&
    next.data.every((row, index) => idOf(row, index) === idOf(last.data[index]!, index)) &&
    (next.getRowId !== undefined || next.data.some((row, index) => isEqual(last.data[index], row)))
  );
};

const givenState = <T extends object>({
  sort,
  page,
  pageSize,
  selection,
}: DataTableProps<T>): DataTableState => ({ sort, page, pageSize, selection });

const isTaken = (last: readonly string[] | undefined, next: readonly string[] | undefined) => {
  if (!last || !next || last === next) return false;
  const kept = new Set(next);
  return last.some((id) => !kept.has(id));
};

const isEveryRowSelected = <T extends object>(props: DataTableProps<T>, own: OwnState) =>
  Boolean(props.selectable && props.selectAllRows && props.manual) &&
  (props.allRowsSelected ?? own.allRows);

export function createTableEngine<T extends object>(
  first: DataTableProps<T>,
  firstT: Translate,
  onOwnChange: (own: OwnState) => void,
) {
  let props = first;
  let t = firstT;
  let own: OwnState = {
    sort: first.defaultSort ?? null,
    page: first.defaultPage ?? 1,
    pageSize: first.defaultPageSize ?? 10,
    selection: first.defaultSelection ?? [],
    hidden: first.defaultHiddenColumns ?? [],
    order: first.defaultColumnOrder,
    widths: first.defaultColumnWidths ?? noWidths,
    expanded: first.defaultExpanded ?? [],
    allRows: first.defaultAllRowsSelected ?? false,
    status: "",
  };
  let isActing = false;
  let askedPage: number | undefined;
  let idOf = first.getRowId;
  let subRowsOf = first.getSubRows;

  const say = (status: string) => {
    own = { ...own, status };
  };
  const sayAgain = (status: string) => {
    if (status === own.status) announce(status, { level: "quiet" });
    else say(status);
  };

  const { table, control, update, change, selected, exportSource } = createDataTable<T>({
    onSortChange: (sort, details) => {
      props.onSortChange?.(sort, details);
      if (details.canceled) return;
      const column = props.columns.find((entry) => entry.key === sort?.key);
      say(sortAnnouncement(column?.header ?? "", sort));
    },
    onSelectionChange: (ids, details) => {
      props.onSelectionChange?.(ids, details);
      if (!details.canceled) say(t("dataTable.selectedCount", { count: ids.length }));
    },
    onPaginationChange: ({ page, pageSize }, details) => {
      if (!isActing) {
        askedPage = page;
        return;
      }
      if (page !== undefined) props.onPageChange?.(page, details);
      if (pageSize !== undefined) props.onPageSizeChange?.(pageSize, details);
      if (details.canceled) return;
      if (pageSize !== undefined) say(pageSizeAnnouncement(pageSize));
      else if (page !== undefined) say(pageAnnouncement(page, table.getPageCount()));
    },
  });

  const getRowId = (row: T, index: number) => (idOf ?? placeOfRow)(row, index);

  const getSubRows = (row: T) => subRowsOf?.(row);

  const sourceOf = (next: DataTableProps<T>, last?: DataTableSource<T>): DataTableSource<T> => {
    const source: DataTableSource<T> = {
      data: next.data,
      origin: last && isEdit(props, next) ? last.origin! : next.data,
      columns: keepEqual(
        last?.columns,
        next.columns.map(({ key, header, sortable, value }) => ({
          key,
          header,
          ...(sortable === undefined ? {} : { sortable }),
          ...(value === undefined ? {} : { value }),
        })),
      ),
      getRowId,
      hasRowIds: next.getRowId !== undefined,
      ...(next.getSubRows && { getSubRows }),
      selectable: next.selectable ?? false,
      manual: next.manual ?? false,
      ...(next.rowCount === undefined ? {} : { rowCount: next.rowCount }),
      ...(next.filters === undefined ? {} : { filters: keepEqual(last?.filters, next.filters) }),
      groupBy: next.groupBy ?? null,
    };
    if (!last) return source;
    const keys = new Set([...Object.keys(last), ...Object.keys(source)]) as Set<
      keyof DataTableSource<T>
    >;
    return [...keys].every((key) => last[key] === source[key]) ? last : source;
  };

  let committed = sourceOf(first);
  let applied = committed;
  update(committed);

  const apply = (source: DataTableSource<T>, next: DataTableProps<T>) => {
    idOf = next.getRowId;
    subRowsOf = next.getSubRows;
    if (source === applied) return;
    applied = source;
    update(source);
  };

  const place = (next: DataTableProps<T>, state: OwnState) => {
    isActing = false;
    apply(committed, props);
    const sort = next.sort === undefined ? props.sort : next.sort;
    control({
      sort: sort === undefined ? state.sort : sort,
      page: next.page ?? props.page ?? state.page,
      pageSize: next.pageSize ?? props.pageSize ?? state.pageSize,
      selection: next.selection ?? props.selection ?? state.selection,
    });
    control(givenState(next));
    askedPage = undefined;
    apply(next === props ? committed : sourceOf(next, committed), next);
  };

  const hasEveryRow = () => isEveryRowSelected(props, own);

  const requestEveryRow = (all: boolean, details: ChangeDetails) => {
    props.onAllRowsSelectedChange?.(all, details);
    if (details.canceled) return false;
    const count = all ? rowTotal(table, props.rowCount) : selected().ids.length;
    own = { ...own, allRows: all, status: t("dataTable.selectedCount", { count }) };
    return true;
  };
  const request = (details: ChangeDetails, run: () => void) => {
    place(props, own);
    isActing = true;
    change(details, run);
    isActing = false;
    const { pageIndex, pageSize } = table.atoms.pagination.get();
    own = {
      ...own,
      sort: currentSort(table),
      page: pageIndex + 1,
      pageSize,
      selection: Object.keys(table.atoms.rowSelection.get()),
    };
  };
  const select = (ids: Iterable<string>, details: ChangeDetails) =>
    request(details, () =>
      table.setRowSelection(Object.fromEntries([...ids].map((id) => [id, true]))),
    );
  const pageIds = () => table.getRowModel().flatRows.map(({ id }) => id);
  const leaveEveryRow = (left: readonly string[], details: ChangeDetails) => {
    const kept = new Set([...selected().ids, ...pageIds()]);
    const isAllowed = flushSync(() => {
      const allowed = requestEveryRow(false, details);
      onOwnChange(own);
      return allowed;
    });
    if (!isAllowed || hasEveryRow()) return;
    for (const id of left) kept.delete(id);
    select(kept, details);
  };

  function read(next: DataTableProps<T>, state: OwnState): TableShown<T> {
    place(next, state);
    const { ids, hidden: notShown } = selected();
    const { pageIndex, pageSize } = table.atoms.pagination.get();
    const isEveryRow = isEveryRowSelected(next, state);
    const pageRows = table.getRowModel().rows.length;
    const isPageSelected = table.getIsAllPageRowsSelected();
    const canSelectAll = Boolean(next.selectable && next.selectAllRows);
    const isAnyUnselected =
      canSelectAll && selectableRows(table).some((row) => !row.getIsSelected());
    const rows: readonly T[] = table.options.data;
    return {
      props: next,
      source: applied,
      askedPage,
      status: state.status,
      hidden: next.hiddenColumns ?? state.hidden,
      order: next.columnOrder ?? state.order,
      widths: next.columnWidths ?? state.widths,
      expanded: next.expanded ?? state.expanded,
      groups: pageGroups(table),
      sort: currentSort(table),
      page: pageIndex + 1,
      pageSize,
      pageCount: Math.max(table.getPageCount(), 1),
      ids,
      notShown,
      rows,
      counted: countedRows(table),
      total: rowTotal(table, next.rowCount),
      isEveryRow,
      isPageSelected: isEveryRow || isPageSelected,
      isMixed: !isEveryRow && !isPageSelected && table.getIsSomePageRowsSelected(),
      hasAllRows: isEveryRow || (!next.manual && !isAnyUnselected && rows.length > pageRows),
      offersAllRows:
        canSelectAll &&
        isPageSelected &&
        !isEveryRow &&
        (next.manual ? (next.rowCount ?? 0) > pageRows : isAnyUnselected),
    };
  }

  const act =
    <Given extends unknown[]>(run: (...given: Given) => void) =>
    (...given: Given) => {
      place(props, own);
      run(...given);
      flushSync(() => onOwnChange({ ...own }));
      return read(props, own);
    };

  const requestExport = (
    format: ExportFormat,
    rows: ExportRequest["rows"],
    columns: readonly DataTableColumnProps<T>[],
  ) => {
    place(props, own);
    return dataTableRequest(
      { format, rows, name: props.exportName ?? props.caption },
      {
        columns,
        sort: currentSort(table),
        filters: props.filters,
        groupBy: props.groupBy,
        ids: selected().ids,
        isEveryRow: hasEveryRow(),
      },
    );
  };

  const exportTable = async (asked: ExportRequest): Promise<ExportTable> => {
    place(props, own);
    const from = exportSource(asked.rows);
    const { columns, columnResize, columnWidths, exportRows } = props;
    const options = {
      request: asked,
      columns,
      noGroup: t("dataTable.noGroup"),
      widths: columnResize ? (columnWidths ?? own.widths) : undefined,
      exportRows,
    };
    const { dataTableExport } = await loadExport();
    return dataTableExport(from, options);
  };

  const askExport = (asked: ExportRequest, details: ChangeDetails) => {
    props.onExport?.(asked, details);
    if (props.manual && !props.exportRows && !details.canceled) details.cancel();
  };

  return {
    own,
    requestExport,
    exportTable,
    askExport,
    say: act(sayAgain),
    read,
    commit: (
      { props: next, source, askedPage: page, pageCount }: TableShown<T>,
      nextT: Translate,
    ) => {
      t = nextT;
      if (next === props) return;
      const last = props;
      const before = own;
      own = {
        ...own,
        ...(last.sort !== undefined && next.sort === undefined && { sort: last.sort }),
        ...(last.page !== undefined && next.page === undefined && { page: last.page }),
        ...(last.pageSize !== undefined &&
          next.pageSize === undefined && { pageSize: last.pageSize }),
        ...(last.selection !== undefined &&
          next.selection === undefined && { selection: last.selection }),
      };
      props = next;
      committed = source;
      if (page !== undefined) {
        const details = createChange("data-change");
        next.onPageChange?.(page, details);
        if (details.canceled) own = { ...own };
        else own = { ...own, page, status: pageAnnouncement(page, pageCount) };
      }
      const isFiltered = !isEqual(last.filters ?? [], next.filters ?? []);
      if ((isFiltered || isTaken(last.selection, next.selection)) && hasEveryRow())
        requestEveryRow(false, createChange("data-change"));
      if (own !== before) onOwnChange(own);
    },
    sort: act((key: string, details: ChangeDetails) =>
      request(details, () => table.getColumn(key)!.toggleSorting()),
    ),
    sortBy: act((sort: DataTableSort | null, details: ChangeDetails) =>
      request(details, () => setSort(table, sort)),
    ),
    goTo: act((page: number, details: ChangeDetails) =>
      request(details, () => table.setPageIndex(page - 1)),
    ),
    resize: act((size: number, details: ChangeDetails) =>
      request(details, () => table.setPageSize(size)),
    ),
    toggleRow: act((id: string, isChecked: boolean, details: ChangeDetails) => {
      const row = table.getRow(id);
      if (hasEveryRow()) leaveEveryRow(branchIds(row), details);
      else request(details, () => checkRow(row, isChecked));
    }),
    togglePage: act((isSelected: boolean, details: ChangeDetails) => {
      if (hasEveryRow()) leaveEveryRow(pageIds(), details);
      else request(details, () => table.toggleAllPageRowsSelected(isSelected));
    }),
    selectAll: act((details: ChangeDetails) => {
      if (props.manual) requestEveryRow(true, details);
      else select([...selected().ids, ...selectableRows(table).map(({ id }) => id)], details);
    }),
    clear: act((details: ChangeDetails) => {
      if (hasEveryRow() && !requestEveryRow(false, details)) return;
      request(details, () => table.resetRowSelection(true));
    }),
    expand: act((id: string, isOpen: boolean, details: ChangeDetails) => {
      const next = toggleExpanded(props.expanded ?? own.expanded, id, isOpen);
      props.onExpandedChange?.(next, details);
      if (!details.canceled) own = { ...own, expanded: next };
    }),
    showColumn: act((key: string, isShown: boolean, details: ChangeDetails) => {
      const next = toggleColumn(props.hiddenColumns ?? own.hidden, key, isShown);
      props.onHiddenColumnsChange?.(next, details);
      if (!details.canceled) own = { ...own, hidden: next };
    }),
    orderColumns: act((order: string[], details: ChangeDetails, text?: string) => {
      props.onColumnOrderChange?.(order, details);
      if (details.canceled) return;
      own = { ...own, order };
      if (text) sayAgain(text);
    }),
    sizeColumns: act((widths: Record<string, number>, details: ChangeDetails, text?: string) => {
      props.onColumnWidthsChange?.(widths, details);
      if (details.canceled) return;
      own = { ...own, widths };
      if (text) sayAgain(text);
    }),
  };
}

export type TableEngine<T extends object> = ReturnType<typeof createTableEngine<T>>;
