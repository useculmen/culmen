import {
  children,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  flush,
  For,
  merge,
  omit,
  onCleanup,
  Repeat,
  Show,
  untrack,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  ariaSort,
  branchIds,
  checkRow,
  columnValue,
  countedRows,
  createDataTable,
  currentSort,
  dataTableRequest,
  isRowChecked,
  openRows,
  pageAnnouncement,
  pageGroups,
  pageSizeAnnouncement,
  rowTotal,
  selectableRows,
  setSort,
  sortAnnouncement,
  sortChoices,
  toggleColumn,
  toggleExpanded,
  type DataTableColumn,
  type DataTableSort,
  type SubRowsOf,
} from "@culmen/core/data-table";
import {
  announce,
  createChange,
  dataTableMessages,
  keepEqual,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type { ExportFormat, ExportRequest, ExportRowsOf } from "@culmen/core/engines/export";
import type { FilterRule } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/data-table";
import { columnsIcon } from "@culmen/icons";
import { attributed, changeFrom } from "../change.ts";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { Pagination } from "../pagination/pagination.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Table } from "../table/table.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { createColumnArrangement } from "./column-arrangement.ts";
import { ColumnLabel, ColumnTools } from "./column-tools.tsx";
import { ExportControl } from "../export-control.tsx";
import { FoldedRow } from "./folded-row.tsx";
import { createNarrow } from "./narrow.ts";
import { SortBy } from "./sort-by.tsx";

type DataTableSpecProps = SpecProps<typeof spec>;

export type DataTableDensity = NonNullable<DataTableSpecProps["density"]>;

export interface DataTableColumnProps<T extends object> extends DataTableColumn<T> {
  cell?: (row: T) => JSX.Element;
  total?: (rows: readonly T[]) => JSX.Element;
}

export interface DataTableProps<T extends object>
  extends
    DataTableSpecProps,
    Omit<
      JSX.HTMLAttributes<HTMLDivElement>,
      keyof DataTableSpecProps | "children" | "onSelectionChange"
    > {
  caption: string;
  data: readonly T[];
  columns: readonly DataTableColumnProps<T>[];
  getRowId?: (row: T, index: number) => string;
  getSubRows?: SubRowsOf<T>;
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  page?: number;
  defaultPage?: number;
  pageSize?: number;
  defaultPageSize?: number;
  pageSizes?: readonly number[];
  selection?: readonly string[];
  defaultSelection?: readonly string[];
  manual?: boolean;
  rowCount?: number;
  totals?: Readonly<Record<string, JSX.Element>>;
  filters?: readonly FilterRule[];
  groupBy?: string | null;
  hiddenColumns?: readonly string[];
  defaultHiddenColumns?: readonly string[];
  columnChoice?: boolean;
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  columnWidths?: Readonly<Record<string, number>>;
  defaultColumnWidths?: Readonly<Record<string, number>>;
  exportFormats?: readonly ExportFormat[];
  exportName?: string;
  exportLimit?: number;
  onExport?: (request: ExportRequest, details: ChangeDetails) => void;
  exportRows?: ExportRowsOf<T>;
  toolbar?: JSX.Element;
  bulkActions?: (ids: Accessor<readonly string[]>, allRows: Accessor<boolean>) => JSX.Element;
  allRowsSelected?: boolean;
  defaultAllRowsSelected?: boolean;
  onAllRowsSelectedChange?: (all: boolean, details: ChangeDetails) => void;
  empty?: JSX.Element;
  rowLabel?: (row: T) => string;
  rowDetail?: (row: T) => JSX.Element;
  rowExpandable?: (row: T) => boolean;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[], details: ChangeDetails) => void;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onSelectionChange?: (ids: string[], details: ChangeDetails) => void;
  onPageChange?: (page: number, details: ChangeDetails) => void;
  onPageSizeChange?: (size: number, details: ChangeDetails) => void;
  onHiddenColumnsChange?: (keys: string[], details: ChangeDetails) => void;
  onColumnOrderChange?: (order: string[], details: ChangeDetails) => void;
  onColumnWidthsChange?: (widths: Record<string, number>, details: ChangeDetails) => void;
  class?: string;
}

const matchRows = <T extends object>(
  own: readonly T[],
  plain: readonly T[],
  subRowsOf: () => SubRowsOf<T> | undefined,
) => {
  let find: Map<T, () => T | undefined> | undefined;
  const pair = (ownRows: () => readonly T[], plainRows: readonly T[]) => {
    for (const [index, row] of plainRows.entries()) {
      const ownRow = () => ownRows()[index];
      find!.set(row, ownRow);
      const ownSubRows = () => {
        const parent = ownRow();
        return (parent && subRowsOf()?.(parent)) ?? [];
      };
      pair(ownSubRows, subRowsOf()?.(row) ?? []);
    }
  };
  return (row: T) => {
    if (own === plain) return row;
    return untrack(() => {
      if (!find) {
        find = new Map();
        pair(() => own, plain);
      }
      return find.get(row)?.() ?? row;
    });
  };
};

const placeOfRow = (_: object, index: number) => String(index);

const draw = <T extends object>(view: (row: T) => JSX.Element, record: Accessor<T>) => {
  const current = merge(record) as T;
  return view(current);
};

export function DataTable<T extends object>(props: DataTableProps<T>) {
  const { t } = useMessages(dataTableMessages);
  const rest = omit(
    props,
    "density",
    "stickyHeader",
    "selectable",
    "loading",
    "selectAllRows",
    "caption",
    "data",
    "columns",
    "getRowId",
    "getSubRows",
    "sort",
    "defaultSort",
    "page",
    "defaultPage",
    "pageSize",
    "defaultPageSize",
    "pageSizes",
    "selection",
    "defaultSelection",
    "manual",
    "rowCount",
    "totals",
    "filters",
    "groupBy",
    "hiddenColumns",
    "defaultHiddenColumns",
    "columnChoice",
    "toolbar",
    "bulkActions",
    "allRowsSelected",
    "defaultAllRowsSelected",
    "onAllRowsSelectedChange",
    "empty",
    "rowLabel",
    "rowDetail",
    "rowExpandable",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "onSortChange",
    "onSelectionChange",
    "onPageChange",
    "onPageSizeChange",
    "onHiddenColumnsChange",
    "columnResize",
    "columnMove",
    "columnOrder",
    "defaultColumnOrder",
    "columnWidths",
    "defaultColumnWidths",
    "onColumnOrderChange",
    "onColumnWidthsChange",
    "exportFormats",
    "exportName",
    "exportLimit",
    "onExport",
    "exportRows",
    "class",
  );
  const [status, setStatus] = createSignal("");
  let saidStatus = "";
  const speaker = createSpeaker(
    () => ({ level: "quiet" }),
    () => {
      const next = untrack(status);
      if (next === saidStatus) return "";
      saidStatus = next;
      return next;
    },
  );
  const { table, control, update, change, selected, exportSource } = untrack(() =>
    createDataTable<T>({
      defaultSort: props.sort === undefined ? props.defaultSort : props.sort,
      defaultPage: props.page ?? props.defaultPage,
      defaultPageSize: props.pageSize ?? props.defaultPageSize,
      defaultSelection: props.selection ?? props.defaultSelection,
      onSortChange: (sort, details) => {
        props.onSortChange?.(sort, details);
        if (details.canceled) return;
        const column = props.columns.find((entry) => entry.key === sort?.key);
        setStatus(sortAnnouncement(column?.header ?? "", sort));
      },
      onSelectionChange: (ids, details) => {
        props.onSelectionChange?.(ids, details);
        if (details.canceled) return;
        setStatus(t("dataTable.selectedCount", { count: ids.length }));
      },
      onPaginationChange: ({ page, pageSize }, details) => {
        if (page !== undefined) props.onPageChange?.(page, details);
        if (pageSize !== undefined) props.onPageSizeChange?.(pageSize, details);
        if (details.canceled) return;
        if (pageSize !== undefined) setStatus(pageSizeAnnouncement(pageSize));
        else if (page !== undefined) setStatus(pageAnnouncement(page, table.getPageCount()));
      },
    }),
  );

  const rows = createMemo(() => {
    const own = props.data;
    const plain = deep(own);
    return { own, plain, ownRow: matchRows(own, plain, () => props.getSubRows) };
  });
  const columns = createMemo<readonly DataTableColumnProps<T>[]>((last) =>
    keepEqual(last, props.columns),
  );
  const engineColumns = createMemo(() => deep(columns()));
  const filters = createMemo(() => props.filters && deep(props.filters));
  const source = createMemo(() => ({
    data: rows().plain,
    origin: rows().own,
    ownRow: rows().ownRow,
    columns: engineColumns(),
    getRowId: props.getRowId ?? placeOfRow,
    hasRowIds: props.getRowId !== undefined,
    ...(props.getSubRows ? { getSubRows: props.getSubRows } : {}),
    selectable: props.selectable ?? false,
    manual: props.manual ?? false,
    ...(props.rowCount === undefined ? {} : { rowCount: props.rowCount }),
    ...(filters() === undefined ? {} : { filters: filters()! }),
    groupBy: props.groupBy ?? null,
  }));
  const controlled = () => ({
    sort: props.sort,
    page: props.page,
    pageSize: props.pageSize,
    selection: props.selection,
  });
  let applied = untrack(source);
  untrack(() => {
    control(controlled());
    update(applied);
  });
  const [version, setVersion] = createSignal(0);
  const subscription = table.store.subscribe(() => setVersion((count) => count + 1));
  onCleanup(() => subscription.unsubscribe());

  createEffect(controlled, control);

  createEffect(source, (next) => {
    if (next === applied) return;
    applied = next;
    update(next);
    setVersion((count) => count + 1);
  });

  const isMixed = () => table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected();

  const state = createMemo(() => {
    version();
    return {
      headers: table.getHeaderGroups()[0]!.headers,
      groups: pageGroups(table),
      sort: currentSort(table),
      page: table.atoms.pagination.get().pageIndex + 1,
      pageSize: table.atoms.pagination.get().pageSize,
      pageCount: Math.max(table.getPageCount(), 1),
      selection: selected(),
      allSelected: table.getIsAllPageRowsSelected(),
      pageRows: table.getRowModel().rows.length,
      unselected: selectableRows(table).some((row) => !row.getIsSelected()),
      someSelected: isMixed(),
      total: rowTotal(table, props.rowCount),
      rows: table.options.data as readonly T[],
      counted: countedRows(table),
    };
  });

  const [ownHidden, setOwnHidden] = createSignal<readonly string[]>(
    untrack(() => props.defaultHiddenColumns ?? []),
  );
  const hidden = () => props.hiddenColumns ?? ownHidden();
  const hasDetailColumn = () => Boolean(props.rowDetail && !props.getSubRows);
  const leading = () => (hasDetailColumn() ? 1 : 0) + (props.selectable ? 1 : 0);
  const say = (text: string) => {
    if (text === untrack(status)) announce(text, { level: "quiet" });
    else setStatus(text);
  };
  let root!: HTMLDivElement;
  const folds = () => columns().some(({ essential }) => essential);
  const narrow = createNarrow(() => root, folds);
  const arrangement = createColumnArrangement(props, { columns, hidden, leading, narrow, say });
  const shownColumns = arrangement.shown;
  const { kept, folded } = arrangement;
  const hasColumnTools = () => Boolean(props.columnMove || props.columnResize);
  const shownHeaders = createMemo(() =>
    kept().flatMap((entry) => {
      const header = state().headers.find(({ column }) => column.id === entry.key);
      return header ? [{ header, entry }] : [];
    }),
  );
  let columnsButton!: HTMLButtonElement;
  const columnMenu = createLazyMenu(() => import("./column-menu.tsx"));
  const showColumn = (key: string, shown: boolean, details: ChangeDetails) => {
    const next = toggleColumn(hidden(), key, shown);
    props.onHiddenColumnsChange?.(next, details);
    if (!details.canceled) setOwnHidden(next);
  };
  const [ownExpanded, setOwnExpanded] = createSignal<readonly string[]>(
    untrack(() => props.defaultExpanded ?? []),
  );
  const expanded = () => props.expanded ?? ownExpanded();
  const expandedIds = createMemo(() => new Set(expanded()));
  const expand = (id: string, open: boolean, details: ChangeDetails) => {
    const next = toggleExpanded(expanded(), id, open);
    props.onExpandedChange?.(next, details);
    if (!details.canceled) setOwnExpanded(next);
  };
  const width = () => kept().length + leading();
  const hasTotal = (entry: DataTableColumnProps<T>) =>
    entry.key in (props.totals ?? {}) || (!props.manual && entry.total !== undefined);
  const totalOf = (entry: DataTableColumnProps<T>) =>
    entry.key in (props.totals ?? {})
      ? props.totals![entry.key]
      : props.manual
        ? undefined
        : entry.total?.(state().counted);
  const firstTotal = createMemo(() => kept().findIndex(hasTotal));
  const foldedTotals = createMemo(() => folded().filter(hasTotal));
  const labelled = () => (firstTotal() < 0 ? kept().length : Math.max(firstTotal(), 1));
  const selectedIds = createMemo(() => state().selection.ids);

  const [ownAllRows, setOwnAllRows] = createSignal(
    untrack(() => props.defaultAllRowsSelected ?? false),
  );
  const allRows = () =>
    Boolean(props.selectable && props.selectAllRows && props.manual) &&
    (props.allRowsSelected ?? ownAllRows());
  const selectedCount = () =>
    allRows() && props.rowCount !== undefined ? state().total : selectedIds().length;
  const requestAllRows = (all: boolean, details: ChangeDetails) => {
    props.onAllRowsSelectedChange?.(all, details);
    if (details.canceled) return false;
    setOwnAllRows(all);
    const count = untrack(() => (all ? state().total : selectedIds().length));
    setStatus(t("dataTable.selectedCount", { count }));
    return true;
  };
  const selectIds = (ids: Iterable<string>, details: ChangeDetails) =>
    change(details, () =>
      table.setRowSelection(Object.fromEntries([...ids].map((id) => [id, true]))),
    );
  const pageIds = () => table.getRowModel().flatRows.map((row) => row.id);
  const leaveAllRows = (left: readonly string[], details: ChangeDetails) => {
    const ids = new Set([...selectedIds(), ...pageIds()]);
    if (!requestAllRows(false, details)) return;
    flush();
    if (allRows()) return;
    for (const id of left) ids.delete(id);
    selectIds(ids, details);
  };
  const selectEveryRow = (details: ChangeDetails) => {
    if (props.manual) requestAllRows(true, details);
    else selectIds([...selectedIds(), ...selectableRows(table).map((row) => row.id)], details);
  };
  const clearSelection = (details: ChangeDetails) => {
    if (allRows() && !requestAllRows(false, details)) return;
    change(details, () => table.resetRowSelection(true));
  };
  const exportFormats = () =>
    props.manual && !props.exportRows && !props.onExport ? [] : (props.exportFormats ?? []);
  const requestExport = (format: ExportFormat, wanted: ExportRequest["rows"]) =>
    dataTableRequest(
      { format, rows: wanted, name: props.exportName ?? props.caption },
      {
        columns: shownColumns(),
        sort: state().sort,
        filters: filters(),
        groupBy: props.groupBy,
        ids: selectedIds(),
        isEveryRow: allRows(),
      },
    );
  const askExport = (request: ExportRequest, details: ChangeDetails) => {
    props.onExport?.(request, details);
    if (props.manual && !props.exportRows && !details.canceled) details.cancel();
  };
  const exportTable = async (request: ExportRequest) => {
    const from = exportSource(request.rows);
    const options = {
      request,
      columns: columns(),
      noGroup: t("dataTable.noGroup"),
      widths: props.columnResize ? arrangement.widths() : undefined,
      exportRows: props.exportRows,
    };
    const { dataTableExport } = await import("@culmen/core/engines/export");
    return dataTableExport(from, options);
  };
  const offersAllRows = () =>
    Boolean(props.selectable && props.selectAllRows) &&
    state().allSelected &&
    !allRows() &&
    (props.manual ? (props.rowCount ?? 0) > state().pageRows : state().unselected);
  const everyRowSelected = () =>
    allRows() || (!props.manual && !state().unselected && state().rows.length > state().pageRows);

  createEffect(
    () => JSON.stringify(props.filters ?? []),
    () => {
      if (untrack(allRows)) requestAllRows(false, createChange("data-change"));
    },
    { defer: true },
  );
  let controlledSelection = untrack(() => props.selection);
  createEffect(
    () => props.selection,
    (selection) => {
      const removed =
        selection !== undefined && controlledSelection?.some((id) => !selection.includes(id));
      controlledSelection = selection;
      if (removed && untrack(allRows)) requestAllRows(false, createChange("data-change"));
    },
  );

  let selectAll: HTMLInputElement | undefined;
  let clear: HTMLButtonElement | undefined;
  createEffect(
    () => (props.selectable ?? false) && !allRows() && state().someSelected,
    (mixed) => {
      if (selectAll) selectAll.indeterminate = mixed;
    },
  );

  const [announceLoading, setAnnounceLoading] = createSignal(false);
  createEffect(
    () => props.loading ?? false,
    (loading) => {
      setAnnounceLoading(loading);
      if (loading) announce(t("dataTable.loading"), { level: "quiet", topic: setAnnounceLoading });
    },
  );

  const toolbar = children(() => props.toolbar);
  let bulk: HTMLDivElement | undefined;
  const returnBulkFocus = () => {
    if (!bulk?.contains(document.activeElement)) return;
    queueMicrotask(() => {
      if (document.activeElement === document.body) selectAll?.focus();
    });
  };

  const label = (row: T) =>
    props.rowLabel?.(row) ?? String((row as Record<string, unknown>)[columns()[0]!.key]);

  const groupLabel = (row: T | undefined) => {
    const key = props.groupBy;
    if (!key || !row) return null;
    const entry = columns().find((candidate) => candidate.key === key);
    const value = columnValue(row, key, entry);
    if (value === null || value === undefined || value === "") return t("dataTable.noGroup");
    return entry?.cell?.(applied.ownRow(row)) ?? String(value);
  };

  const sortsByFold = () => folded().some(({ sortable }) => sortable);

  return (
    <div
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-data-table", props.class]}
      data-folds={folds() ? "" : undefined}
      data-narrow={narrow() ? "" : undefined}
      data-selectable={props.selectable ? "" : undefined}
    >
      <Show
        when={
          toolbar() !== undefined ||
          props.columnChoice ||
          exportFormats().length > 0 ||
          sortsByFold()
        }
      >
        <div class="culmen-data-table__toolbar">
          <div class="culmen-data-table__tools">{toolbar()}</div>
          <Show when={sortsByFold()}>
            <SortBy
              choice={sortChoices(arrangement.ordered(), shownColumns(), state().sort)}
              onSort={(sort, event) => {
                change(changeFrom("item-press", event), () => setSort(table, sort));
                flush();
              }}
            />
          </Show>
          <Show when={props.columnChoice}>
            <button
              {...columnMenu.trigger}
              ref={columnsButton}
              class="culmen-button culmen-data-table__columns"
              type="button"
              data-variant="outline"
              data-size="sm"
            >
              <Icon icon={columnsIcon} size="sm" decorative />
              {t("dataTable.columns")}
            </button>
            <Show when={columnMenu.loaded()} keyed>
              {({ ColumnMenu }) => (
                <ColumnMenu
                  anchor={columnsButton}
                  open={columnMenu.open()}
                  onClose={columnMenu.close}
                  label={t("dataTable.columns")}
                  columns={arrangement.ordered().filter((entry) => entry.hideable !== false)}
                  shown={shownColumns().map((entry) => entry.key)}
                  onShow={showColumn}
                />
              )}
            </Show>
          </Show>
          <Show when={exportFormats().length > 0}>
            <ExportControl
              block="culmen-data-table"
              formats={exportFormats()}
              selected={selectedCount() || null}
              limit={props.exportLimit}
              request={requestExport}
              table={exportTable}
              onExport={askExport}
              say={say}
            />
          </Show>
        </div>
      </Show>
      <div
        class="culmen-data-table__scroll"
        role={props.stickyHeader ? undefined : "group"}
        aria-label={props.stickyHeader ? undefined : props.caption}
        tabindex={props.stickyHeader ? undefined : "0"}
      >
        <Table.Root
          class="culmen-data-table__table"
          density={props.density ?? "comfortable"}
          stickyHeader={props.stickyHeader ?? false}
          aria-busy={props.loading ? "true" : undefined}
          data-resizable={arrangement.layout() ? "" : undefined}
          style={
            arrangement.layout()
              ? { "--culmen-data-table-width": arrangement.layout()!.table }
              : undefined
          }
        >
          <Table.Caption>{props.caption}</Table.Caption>
          <Show when={arrangement.layout()}>
            {(layout) => (
              <colgroup>
                <For each={layout().columns} keyed={false}>
                  {(inlineSize) => <col style={{ "inline-size": inlineSize() }} />}
                </For>
              </colgroup>
            )}
          </Show>
          <Table.Head>
            <Table.Row>
              <Show when={hasDetailColumn()}>
                <Table.Header class="culmen-data-table__expand-column">
                  <span class="culmen-visually-hidden">{t("dataTable.details")}</span>
                </Table.Header>
              </Show>
              <Show when={props.selectable}>
                <Table.Header>
                  <input
                    ref={selectAll}
                    class="culmen-checkbox__input culmen-data-table__select"
                    type="checkbox"
                    aria-label={t("dataTable.selectAll")}
                    checked={allRows() || state().allSelected}
                    onChange={(event) => {
                      const { checked } = event.currentTarget;
                      const details = changeFrom("select-all-press", event);
                      if (allRows()) leaveAllRows(pageIds(), details);
                      else change(details, () => table.toggleAllPageRowsSelected(checked));
                      flush();
                      event.currentTarget.checked = allRows() || table.getIsAllPageRowsSelected();
                      event.currentTarget.indeterminate = !allRows() && isMixed();
                    }}
                  />
                </Table.Header>
              </Show>
              <For each={shownHeaders()} keyed={({ entry }) => entry.key}>
                {(item) => (
                  <Table.Header
                    align={item().entry.align ?? "start"}
                    aria-label={hasColumnTools() ? item().entry.header : undefined}
                    data-nowrap={item().entry.nowrap ? "" : undefined}
                    data-movable={
                      props.columnMove && item().entry.movable !== false ? "" : undefined
                    }
                    data-moving={arrangement.isMoving(item().entry.key) ? "" : undefined}
                    data-drop={arrangement.dropOn(item().entry.key)}
                    data-resizing={arrangement.resizing() === item().entry.key ? "" : undefined}
                    onPointerDown={(event) =>
                      arrangement.startMove(item().entry.key, event.currentTarget, event)
                    }
                    aria-sort={
                      item().entry.sortable
                        ? ariaSort(
                            state().sort?.key === item().entry.key
                              ? item().header.column.getIsSorted()
                              : false,
                          )
                        : undefined
                    }
                  >
                    <Show
                      when={item().entry.sortable}
                      fallback={
                        <ColumnLabel text={item().entry.header} wrapped={hasColumnTools()} />
                      }
                    >
                      <button
                        class="culmen-data-table__sort"
                        type="button"
                        data-direction={
                          state().sort?.key === item().entry.key
                            ? state().sort?.direction
                            : undefined
                        }
                        onClick={(event) =>
                          change(changeFrom("sort-press", event), () =>
                            item().header.column.toggleSorting(),
                          )
                        }
                      >
                        <ColumnLabel text={item().entry.header} wrapped={hasColumnTools()} />
                      </button>
                    </Show>
                    <Show when={hasColumnTools()}>
                      <ColumnTools
                        id={item().entry.key}
                        header={item().entry.header}
                        arrangement={arrangement}
                      />
                    </Show>
                  </Table.Header>
                )}
              </For>
            </Table.Row>
          </Table.Head>
          <For each={state().groups} keyed={(group) => group.key}>
            {(group) => (
              <Table.Body>
                <Show when={props.groupBy && group().rows.length > 0}>
                  <Table.Row class="culmen-data-table__group">
                    <Table.Header scope="rowgroup" colspan={width()}>
                      {groupLabel(group().rows[0]?.original)}
                      <Show when={group().count !== null}>
                        <span class="culmen-data-table__group-count">{group().count}</span>
                      </Show>
                    </Table.Header>
                  </Table.Row>
                </Show>
                <For
                  each={openRows(group().rows, expandedIds())}
                  keyed={(row) => row.id}
                  fallback={
                    <Show
                      when={props.loading}
                      fallback={
                        <Table.Row>
                          <Table.Cell class="culmen-data-table__empty" colspan={width()}>
                            {props.empty ?? t("dataTable.empty")}
                          </Table.Cell>
                        </Table.Row>
                      }
                    >
                      <Repeat count={state().pageSize}>
                        {() => (
                          <Table.Row class="culmen-data-table__skeleton-row" aria-hidden="true">
                            <Repeat count={leading()}>{() => <Table.Cell />}</Repeat>
                            <For each={kept()}>
                              {(entry) => (
                                <Table.Cell align={entry.align ?? "start"}>
                                  <Skeleton shape="text" />
                                </Table.Cell>
                              )}
                            </For>
                          </Table.Row>
                        )}
                      </Repeat>
                    </Show>
                  }
                >
                  {(row) => {
                    const record = createMemo(() => applied.ownRow(row().original));
                    const detail = createUniqueId();
                    const hasRows = () => row().subRows.length > 0;
                    const hasDetail = () =>
                      props.rowDetail !== undefined && (props.rowExpandable?.(record()) ?? true);
                    const expandable = () =>
                      hasDetail() ||
                      hasRows() ||
                      Boolean(props.getSubRows && props.rowExpandable?.(record()));
                    const open = () => expanded().includes(row().id);
                    const checked = () => (version(), allRows() || isRowChecked(row()));
                    let box: HTMLInputElement | undefined;
                    createEffect(
                      () => props.selectable && checked() === "mixed",
                      (mixed) => {
                        if (box) box.indeterminate = Boolean(mixed);
                      },
                    );
                    const expandButton = () => (
                      <Show when={expandable()}>
                        <button
                          class="culmen-data-table__expand"
                          type="button"
                          aria-label={t(
                            props.getSubRows ? "dataTable.nestedRows" : "dataTable.rowDetails",
                            { label: label(record()) },
                          )}
                          aria-expanded={open() ? "true" : "false"}
                          aria-controls={hasDetail() ? detail : undefined}
                          onClick={(event) =>
                            expand(row().id, !open(), changeFrom("expand-press", event))
                          }
                        />
                      </Show>
                    );
                    const content = (entry: DataTableColumnProps<T>) =>
                      entry.cell
                        ? draw(entry.cell, record)
                        : String(columnValue(record(), entry.key, entry) ?? "");
                    return (
                      <>
                        <Table.Row selected={checked() === true}>
                          <Show when={hasDetailColumn()}>
                            <Table.Cell class="culmen-data-table__expand-column">
                              {expandButton()}
                            </Table.Cell>
                          </Show>
                          <Show when={props.selectable}>
                            <Table.Cell>
                              <input
                                ref={(element) => (box = element)}
                                class="culmen-checkbox__input culmen-data-table__select"
                                type="checkbox"
                                aria-label={t("dataTable.selectRow", {
                                  label: label(record()),
                                })}
                                checked={checked() === true}
                                onClick={(event) => {
                                  const pressed = event.currentTarget;
                                  const wanted = pressed.checked;
                                  const details = changeFrom("row-press", event);
                                  if (allRows()) leaveAllRows(branchIds(row()), details);
                                  else change(details, () => checkRow(row(), wanted));
                                  flush();
                                  pressed.checked = checked() === true;
                                  pressed.indeterminate = checked() === "mixed";
                                }}
                              />
                            </Table.Cell>
                          </Show>
                          <For each={kept()}>
                            {(entry, index) => (
                              <Table.Cell
                                align={entry.align ?? "start"}
                                data-nowrap={entry.nowrap ? "" : undefined}
                              >
                                <Show
                                  when={props.getSubRows && index() === 0}
                                  fallback={content(entry)}
                                >
                                  <div
                                    class="culmen-data-table__branch"
                                    style={{ "--data-table-level": row().depth + 1 }}
                                  >
                                    <Show when={row().depth > 0}>
                                      <span class="culmen-visually-hidden">
                                        {t("dataTable.level", { level: row().depth + 1 })}
                                      </span>
                                    </Show>
                                    {expandButton()}
                                    <div class="culmen-data-table__branch-content">
                                      {content(entry)}
                                    </div>
                                  </div>
                                </Show>
                              </Table.Cell>
                            )}
                          </For>
                        </Table.Row>
                        <Show when={folded().length > 0}>
                          <FoldedRow
                            columns={folded()}
                            width={width()}
                            level={props.getSubRows ? row().depth + 1 : undefined}
                            selected={checked() === true}
                          >
                            {(entry) => content(entry)}
                          </FoldedRow>
                        </Show>
                        <Show when={hasDetail()}>
                          <Table.Row id={detail} class="culmen-data-table__detail" hidden={!open()}>
                            <Table.Cell colspan={width()}>
                              <Show when={open()}>
                                {props.rowDetail && draw(props.rowDetail, record)}
                              </Show>
                            </Table.Cell>
                          </Table.Row>
                        </Show>
                      </>
                    );
                  }}
                </For>
              </Table.Body>
            )}
          </For>
          <Show when={(firstTotal() >= 0 || foldedTotals().length > 0) && state().rows.length > 0}>
            <Table.Foot>
              <Table.Row class="culmen-data-table__totals">
                <Table.Header scope="row" colspan={leading() + labelled()}>
                  {t("dataTable.total")}
                  <Show when={firstTotal() === 0}>
                    {" "}
                    <span class="culmen-data-table__total-value">{totalOf(kept()[0]!)}</span>
                  </Show>
                </Table.Header>
                <For each={kept().slice(labelled())}>
                  {(entry) => (
                    <Table.Cell align={entry.align ?? "start"}>{totalOf(entry)}</Table.Cell>
                  )}
                </For>
              </Table.Row>
              <Show when={foldedTotals().length > 0}>
                <FoldedRow
                  class="culmen-data-table__totals"
                  columns={foldedTotals()}
                  width={width()}
                >
                  {(entry) => totalOf(entry)}
                </FoldedRow>
              </Show>
            </Table.Foot>
          </Show>
        </Table.Root>
      </div>
      <Show
        when={
          props.selectable && (state().selection.ids.length > 0 || allRows()) && props.bulkActions
        }
      >
        {(actions) => {
          onCleanup(returnBulkFocus);
          return (
            <div
              ref={bulk}
              class="culmen-data-table__bulk"
              role="group"
              aria-label={t("dataTable.bulk")}
            >
              <span class="culmen-data-table__bulk-count">
                {state().selection.hidden === 0
                  ? t("dataTable.selectedCount", { count: selectedCount() })
                  : t("dataTable.selectedHidden", {
                      count: selectedCount(),
                      hidden: state().selection.hidden,
                    })}
              </span>
              <Show when={offersAllRows()}>
                <Button
                  class="culmen-data-table__select-all-rows"
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    selectEveryRow(changeFrom("select-all-rows-press", event));
                    flush();
                    if (!offersAllRows()) clear?.focus();
                  }}
                >
                  {t("dataTable.selectAllRows", { count: state().total })}
                </Button>
              </Show>
              {actions()(selectedIds, allRows)}
              <Button
                ref={(element: HTMLButtonElement) => (clear = element)}
                class="culmen-data-table__bulk-clear"
                variant="ghost"
                size="sm"
                onClick={(event) => clearSelection(changeFrom("clear-press", event))}
              >
                {t("dataTable.clearSelection")}
              </Button>
            </div>
          );
        }}
      </Show>
      <div class="culmen-data-table__footer">
        <Show when={props.selectable}>
          <span class="culmen-data-table__count">
            {t("dataTable.selected", {
              count: allRows()
                ? state().total
                : state().selection.ids.length - state().selection.hidden,
              total: state().total,
            })}
          </span>
          <Show when={!props.bulkActions && offersAllRows()}>
            <Button
              class="culmen-data-table__select-all-rows"
              variant="ghost"
              size="sm"
              onClick={(event) => {
                selectEveryRow(changeFrom("select-all-rows-press", event));
                flush();
                if (!offersAllRows()) clear?.focus();
              }}
            >
              {t("dataTable.selectAllRows", { count: state().total })}
            </Button>
          </Show>
          <Show when={!props.bulkActions && props.selectAllRows && everyRowSelected()}>
            <Button
              ref={(element: HTMLButtonElement) => (clear = element)}
              class="culmen-data-table__count-clear"
              variant="ghost"
              size="sm"
              onClick={(event) => {
                clearSelection(changeFrom("clear-press", event));
                flush();
                if (!everyRowSelected()) selectAll?.focus();
              }}
            >
              {t("dataTable.clearSelection")}
            </Button>
          </Show>
        </Show>
        <Show when={props.pageSizes}>
          {(sizes) => (
            <label class="culmen-data-table__page-size">
              {t("dataTable.rowsPerPage")}
              <span class="culmen-native-select" data-size="sm" data-choices={sizes().join("\n")}>
                <select
                  class="culmen-native-select__input"
                  value={String(state().pageSize)}
                  onChange={(event) => {
                    const size = Number(event.currentTarget.value);
                    change(changeFrom("item-press", event), () => table.setPageSize(size));
                    event.currentTarget.value = String(table.atoms.pagination.get().pageSize);
                  }}
                >
                  <For each={sizes()}>{(size) => <option value={String(size)}>{size}</option>}</For>
                </select>
              </span>
            </label>
          )}
        </Show>
        <Pagination.Root
          page={state().page}
          pageCount={state().pageCount}
          onPageChange={attributed((page: number, details) =>
            change(details, () => table.setPageIndex(page - 1)),
          )}
        >
          <Pagination.List />
        </Pagination.Root>
      </div>
      <div class="culmen-data-table__status" aria-live="polite" ref={speaker}>
        {status()}
        <Show when={announceLoading()}>
          <span>{t("dataTable.loading")}</span>
        </Show>
      </div>
    </div>
  );
}
