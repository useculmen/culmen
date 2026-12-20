import { createEffect, createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  ariaSort,
  createDataTable,
  currentSort,
  pageAnnouncement,
  pageSizeAnnouncement,
  sortAnnouncement,
  type DataTableColumn,
  type DataTableSort,
} from "@culmen/core/data-table";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/data-table";
import { Pagination } from "../pagination/pagination.tsx";
import { Table } from "../table/table.tsx";
import { useLocale } from "../locale/locale.tsx";

type DataTableSpecProps = SpecProps<typeof spec>;

export type DataTableDensity = NonNullable<DataTableSpecProps["density"]>;

export interface DataTableColumnProps<T extends object> extends DataTableColumn<T> {
  cell?: (row: T) => JSX.Element;
}

export interface DataTableProps<T extends object> extends DataTableSpecProps {
  caption: string;
  data: readonly T[];
  columns: readonly DataTableColumnProps<T>[];
  getRowId: (row: T, index: number) => string;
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
  empty?: JSX.Element;
  rowLabel?: (row: T) => string;
  onSortChange?: (sort: DataTableSort | null) => void;
  onSelectionChange?: (ids: string[]) => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  class?: string;
}

export function DataTable<T extends object>(props: DataTableProps<T>) {
  const { t } = useLocale();
  const [status, setStatus] = createSignal("");
  const { table, control, update } = createDataTable<T>({
    ...untrack(() => ({
      defaultSort: props.sort === undefined ? props.defaultSort : props.sort,
      defaultPage: props.page ?? props.defaultPage,
      defaultPageSize: props.pageSize ?? props.defaultPageSize,
      defaultSelection: props.selection ?? props.defaultSelection,
    })),
    onSortChange: (sort) => {
      const column = props.columns.find((entry) => entry.key === sort?.key);
      setStatus(sortAnnouncement(column?.header ?? "", sort));
      props.onSortChange?.(sort);
    },
    onSelectionChange: (ids) => props.onSelectionChange?.(ids),
    onPageChange: (page) => {
      setStatus(pageAnnouncement(page, table.getPageCount()));
      props.onPageChange?.(page);
    },
    onPageSizeChange: (size) => {
      setStatus(pageSizeAnnouncement(size));
      props.onPageSizeChange?.(size);
    },
  });
  const source = createMemo(() => ({
    data: props.data,
    columns: props.columns,
    getRowId: props.getRowId,
    selectable: props.selectable ?? false,
    manual: props.manual ?? false,
    ...(props.rowCount === undefined ? {} : { rowCount: props.rowCount }),
  }));
  let applied = untrack(source);
  update(applied);
  const [version, setVersion] = createSignal(0);
  const subscription = table.store.subscribe(() => setVersion((count) => count + 1));
  onCleanup(() => subscription.unsubscribe());

  createEffect(
    () => ({
      sort: props.sort,
      page: props.page,
      pageSize: props.pageSize,
      selection: props.selection,
    }),
    control,
  );

  createEffect(source, (next) => {
    if (next === applied) return;
    applied = next;
    update(next);
    setVersion((count) => count + 1);
  });

  const state = createMemo(() => {
    version();
    return {
      headers: table.getHeaderGroups()[0]!.headers,
      rows: table.getRowModel().rows,
      sort: currentSort(table),
      page: table.atoms.pagination.get().pageIndex + 1,
      pageSize: table.atoms.pagination.get().pageSize,
      pageCount: Math.max(table.getPageCount(), 1),
      selected: Object.values(table.atoms.rowSelection.get()).filter(Boolean).length,
      allSelected: table.getIsAllPageRowsSelected(),
      someSelected: table.getIsSomePageRowsSelected(),
      total: props.rowCount ?? props.data.length,
    };
  });

  let selectAll: HTMLInputElement | undefined;
  createEffect(
    () => (props.selectable ?? false) && state().someSelected,
    (mixed) => {
      if (selectAll) selectAll.indeterminate = mixed;
    },
  );

  const column = (key: string) => props.columns.find((entry) => entry.key === key)!;
  const label = (row: T) =>
    props.rowLabel?.(row) ?? String((row as Record<string, unknown>)[props.columns[0]!.key]);

  return (
    <div
      class={["culmen-data-table", props.class]}
      data-selectable={props.selectable ? "" : undefined}
    >
      <Table.Root class="culmen-data-table__table" density={props.density ?? "comfortable"}>
        <Table.Caption>{props.caption}</Table.Caption>
        <Table.Head>
          <Table.Row>
            <Show when={props.selectable}>
              <Table.Header>
                <input
                  ref={selectAll}
                  class="culmen-checkbox__input culmen-data-table__select"
                  type="checkbox"
                  aria-label={t("dataTable.selectAll")}
                  checked={state().allSelected}
                  onChange={(event) => {
                    table.toggleAllPageRowsSelected(event.currentTarget.checked);
                    event.currentTarget.checked = table.getIsAllPageRowsSelected();
                    event.currentTarget.indeterminate = table.getIsSomePageRowsSelected();
                  }}
                />
              </Table.Header>
            </Show>
            <For each={state().headers}>
              {(header) => {
                const entry = column(header.column.id);
                return (
                  <Table.Header
                    align={entry.align ?? "start"}
                    aria-sort={
                      entry.sortable
                        ? ariaSort(
                            state().sort?.key === entry.key ? header.column.getIsSorted() : false,
                          )
                        : undefined
                    }
                  >
                    <Show when={entry.sortable} fallback={entry.header}>
                      <button
                        class="culmen-data-table__sort"
                        type="button"
                        data-direction={
                          state().sort?.key === entry.key ? state().sort?.direction : undefined
                        }
                        onClick={() => header.column.toggleSorting()}
                      >
                        {entry.header}
                      </button>
                    </Show>
                  </Table.Header>
                );
              }}
            </For>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          <For
            each={state().rows}
            fallback={
              <Table.Row>
                <Table.Cell
                  class="culmen-data-table__empty"
                  colspan={props.columns.length + (props.selectable ? 1 : 0)}
                >
                  {props.empty ?? t("dataTable.empty")}
                </Table.Cell>
              </Table.Row>
            }
          >
            {(row) => (
              <Table.Row selected={(version(), row.getIsSelected())}>
                <Show when={props.selectable}>
                  <Table.Cell>
                    <input
                      class="culmen-checkbox__input culmen-data-table__select"
                      type="checkbox"
                      aria-label={t("dataTable.selectRow", { label: label(row.original) })}
                      checked={(version(), row.getIsSelected())}
                      onClick={(event) => {
                        row.getToggleSelectedHandler()(event);
                        event.currentTarget.checked = row.getIsSelected();
                      }}
                    />
                  </Table.Cell>
                </Show>
                <For each={props.columns}>
                  {(entry) => (
                    <Table.Cell align={entry.align ?? "start"}>
                      {entry.cell?.(row.original) ?? String(row.getValue(entry.key) ?? "")}
                    </Table.Cell>
                  )}
                </For>
              </Table.Row>
            )}
          </For>
        </Table.Body>
      </Table.Root>
      <div class="culmen-data-table__footer">
        <Show when={props.selectable}>
          <span class="culmen-data-table__count">
            {state().selected} of {state().total} rows selected
          </span>
        </Show>
        <Show when={props.pageSizes}>
          {(sizes) => (
            <label class="culmen-data-table__page-size">
              Rows per page
              <span class="culmen-native-select" data-size="sm">
                <select
                  class="culmen-native-select__input"
                  value={String(state().pageSize)}
                  onChange={(event) => {
                    table.setPageSize(Number(event.currentTarget.value));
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
          onPageChange={(page) => table.setPageIndex(page - 1)}
        >
          <Pagination.List />
        </Pagination.Root>
      </div>
      <div class="culmen-data-table__status" aria-live="polite">
        {status()}
      </div>
    </div>
  );
}
