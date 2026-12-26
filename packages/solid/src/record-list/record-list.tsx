import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  deep,
  merge,
  omit,
  onCleanup,
  snapshot,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { createChange, keepEqual, recordListMessages, type ChangeDetails } from "@culmen/core";
import { toggleColumn, type DataTableSort } from "@culmen/core/data-table";
import type { RowSource } from "@culmen/core/engines/grid";
import {
  changeRecordView,
  countRecords,
  createRecordRows,
  isRecordViewChanged,
  movedColumns,
  recordEmpty,
  recordFilters,
  recordLoad,
  recordPage,
  recordView,
  resetRecordView,
  saveRecordView,
  sentAfter,
  type RecordAction,
  type RecordRows,
  type RecordRowsState,
  type RecordView,
  type SavedRecordView,
} from "@culmen/core/engines/records";
import type { FilterField, FilterRule } from "@culmen/core/filter";
import { columnsIcon, type IconSource } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import type { DataGridColumnProps, DataGridProps } from "../data-grid/data-grid.tsx";
import type { DataTableColumnProps, DataTableProps } from "../data-table/data-table.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { createFocusReturn } from "../focus-return.ts";
import { Icon } from "../icon/icon.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { createBulk } from "./bulk.tsx";
import { SearchBox } from "./search-box.tsx";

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

interface RecordListShared extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "onSelectionChange"
> {
  label: string;
  views?: readonly SavedRecordView[];
  onViewsChange?: (views: SavedRecordView[], details: ChangeDetails) => void;
  view?: RecordView;
  defaultView?: RecordView;
  onViewChange?: (view: RecordView, details: ChangeDetails) => void;
  fields?: readonly FilterField[];
  searchKeys?: readonly string[];
  groupings?: readonly string[];
  empty?: JSX.Element;
  class?: string;
}

export interface RecordListTableProps<T extends object> extends RecordListShared {
  grid?: false;
  columns: readonly DataTableColumnProps<T>[];
  getRowId: (row: T) => string;
  rows?: readonly T[];
  source?: RowSource<T>;
  loading?: boolean;
  loadFailed?: boolean;
  outdated?: boolean;
  onRetry?: () => void;
  selection?: readonly string[];
  defaultSelection?: readonly string[];
  onSelectionChange?: (ids: string[], details: ChangeDetails) => void;
  actions?: readonly RecordListAction[];
  children: (table: BoundTableProps<T>) => JSX.Element;
}

export interface RecordListGridProps<T extends object> extends RecordListShared {
  grid: true;
  columns: readonly DataGridColumnProps<T>[];
  source: RowSource<T>;
  children: (grid: BoundGridProps<T>) => JSX.Element;
}

export type RecordListProps<T extends object> = RecordListTableProps<T> | RecordListGridProps<T>;

const searchWait = 300;

const nothingLoaded = {
  rows: [],
  total: null,
  page: 1,
  loading: true,
  failed: false,
  outdated: false,
};

const sortsOf = (sort: DataTableSort | null) => (sort ? [sort] : []);

export function RecordList<T extends object>(props: RecordListProps<T>) {
  const { t } = useMessages(recordListMessages);
  const rest = omit(
    props as RecordListTableProps<T>,
    "grid",
    "columns",
    "getRowId",
    "rows",
    "source",
    "label",
    "views",
    "onViewsChange",
    "view",
    "defaultView",
    "onViewChange",
    "fields",
    "searchKeys",
    "groupings",
    "empty",
    "loading",
    "loadFailed",
    "outdated",
    "onRetry",
    "selection",
    "defaultSelection",
    "onSelectionChange",
    "actions",
    "children",
    "class",
  );
  const table = () => (props.grid ? undefined : props);
  let root!: HTMLDivElement;
  let region!: HTMLDivElement;
  let returnTo: HTMLElement | null = null;

  const views = createMemo<readonly SavedRecordView[]>((last) =>
    keepEqual(last, deep(props.views ?? [])),
  );
  const base = createMemo(() =>
    views().length === 0 && props.defaultView ? deep(props.defaultView) : undefined,
  );
  const [ownView, setOwnView] = createSignal(
    untrack(() => (props.defaultView ? snapshot(props.defaultView) : recordView(views()))),
  );
  const view = createMemo<RecordView>((last) => keepEqual(last, deep(props.view ?? ownView())));
  const saved = () => views().find(({ id }) => id === view().view);
  const isChanged = createMemo(() => isRecordViewChanged(view(), views(), base()));

  let sent: readonly RecordView[] = [];
  createEffect(view, (now) => {
    sent = sentAfter(sent, now) ?? [];
  });
  const newest = () => sent.at(-1) ?? untrack(view);
  const change = (patch: Partial<RecordView>, details: ChangeDetails) =>
    untrack(() => {
      const before = sent;
      const from = newest();
      const next = changeRecordView(from, patch);
      if (next === from) return;
      sent = [...before, next];
      props.onViewChange?.(next, details);
      if (details.canceled) sent = before;
      else setOwnView(next);
    });
  const goToPage = (page: number, from: number) => {
    if (newest().page === from) change({ page }, createChange("data-change"));
  };

  const filters = createMemo<readonly FilterRule[]>((last) =>
    keepEqual(last, recordFilters(view(), props.searchKeys ?? [])),
  );
  const wanted = createMemo(() => {
    const { sorts, groupBy, page, pageSize } = view();
    return props.grid
      ? { order: { filters: filters(), sorts: [] }, page: 1, pageSize: 0 }
      : { order: { filters: filters(), sorts, groupBy }, page, pageSize };
  });

  const [loaded, setLoaded] = createSignal<RecordRowsState<T>>(nothingLoaded);
  let records: { source: RowSource<T>; rows: RecordRows<T> } | undefined;
  let askedPage = 1;
  const follow = (state: RecordRowsState<T>) => {
    setLoaded(() => state);
    if (!state.loading && !state.failed && state.page < askedPage) goToPage(state.page, askedPage);
  };
  createEffect(
    () => ({ source: props.source, wanted: wanted() }),
    ({ source, wanted: { order, page, pageSize } }) => {
      if (source !== records?.source) {
        records?.rows.destroy();
        records = source && { source, rows: createRecordRows(source, follow) };
        setLoaded(() => nothingLoaded);
      }
      askedPage = page;
      untrack(() => records?.rows.ask(order, page, pageSize));
    },
  );
  onCleanup(() => records?.rows.destroy());

  const rows = createMemo((): readonly T[] =>
    props.source ? loaded().rows : (table()?.rows ?? []),
  );
  const load = createMemo(() => {
    if (props.source) return loaded();
    const { loading = false, loadFailed: failed = false, outdated = false } = table() ?? {};
    return { loading, failed, outdated };
  });
  const total = createMemo(() => {
    if (props.source) return loaded().total;
    if (rows().length === 0 && (load().loading || load().failed)) return null;
    return countRecords(rows(), table()?.columns ?? [], filters());
  });
  createEffect(
    () => {
      const { page } = view();
      const last = recordPage(view(), total());
      return props.source || total() === null || last === page ? null : { last, page };
    },
    (pastEnd) => {
      if (pastEnd) goToPage(pastEnd.last, pastEnd.page);
    },
  );

  const bulk = createBulk<T>({
    list: table,
    rows,
    total,
    view,
    root: () => root,
    onEnd: () => {
      if (records && !records.source.subscribe) records.rows.refresh();
    },
  });

  const emptyKind = createMemo(() => {
    const { loading, failed, outdated } = load();
    if (bulk.isRunning() || (loading && !outdated) || (props.grid && failed)) return null;
    const kind = recordEmpty(view(), total());
    return kind === "nothing-yet" && props.empty === undefined ? null : kind;
  });
  const shown = createMemo(() => {
    const { loading, failed, outdated } = load();
    return recordLoad({
      hasRows: props.grid || rows().length > 0,
      loading: !props.grid && loading,
      failed: !props.grid && failed,
      outdated: !props.grid && outdated,
      empty: emptyKind(),
    });
  });
  const retry = () => (props.source ? () => records?.rows.retry() : table()?.onRetry);

  const focus = createFocusReturn(
    () => root,
    () => [isChanged(), bulk.run()?.status, shown().status, shown().empty],
    () => {
      const pressed = bulk.pressed();
      const header = pressed && root.querySelector<HTMLElement>('thead input[type="checkbox"]');
      return [returnTo, pressed, header].find((element) => element?.isConnected) ?? region;
    },
  );
  const pressView = () => {
    returnTo = root.querySelector('.culmen-record-list__saved [aria-pressed="true"]');
  };
  const reset = (event: Event) =>
    change(resetRecordView(newest(), views(), base()), changeFrom("reset-press", event));

  let columnsButton!: HTMLButtonElement;
  const columnMenu = createLazyMenu(() => import("../data-table/column-menu.tsx"));

  const title = () => {
    const now = saved();
    return now ? t("recordList.inView", { list: props.label, view: now.label }) : props.label;
  };
  const arrangement = {
    get filters() {
      return filters();
    },
    get groupBy() {
      return view().groupBy;
    },
    get sort() {
      return view().sorts[0] ?? null;
    },
    get columnOrder() {
      return view().columnOrder;
    },
    get columnWidths() {
      return view().columnWidths;
    },
    onSortChange: (sort: DataTableSort | null, details: ChangeDetails) =>
      change({ sorts: sortsOf(sort) }, details),
    onColumnOrderChange: (moved: string[], details: ChangeDetails) =>
      change({ columnOrder: movedColumns(props.columns, newest().columnOrder, moved) }, details),
    onColumnWidthsChange: (columnWidths: Record<string, number>, details: ChangeDetails) =>
      change({ columnWidths }, details),
  };
  const gridColumns = createMemo(() =>
    props.grid ? props.columns.filter(({ key }) => !view().hiddenColumns.includes(key)) : [],
  );
  const boundGrid: BoundGridProps<T> = merge(arrangement, {
    get "aria-label"() {
      return title();
    },
    get source() {
      return props.source!;
    },
    get columns() {
      return gridColumns();
    },
    get empty() {
      return t("recordList.noMatch");
    },
  });
  const boundTable: BoundTableProps<T> = merge(arrangement, bulk.bound, {
    get caption() {
      return title();
    },
    get data() {
      return rows();
    },
    get columns() {
      return table()?.columns ?? [];
    },
    get getRowId() {
      return table()!.getRowId;
    },
    get page() {
      return recordPage(view(), total());
    },
    get pageSize() {
      return view().pageSize;
    },
    get manual() {
      return props.source !== undefined;
    },
    get rowCount() {
      return total() ?? 0;
    },
    get loading() {
      return shown().isFirst;
    },
    get hiddenColumns() {
      return view().hiddenColumns;
    },
    onPageChange: (page: number, details: ChangeDetails) => change({ page }, details),
    onPageSizeChange: (pageSize: number, details: ChangeDetails) => change({ pageSize }, details),
    onHiddenColumnsChange: (hiddenColumns: string[], details: ChangeDetails) =>
      change({ hiddenColumns }, details),
  });

  const hideable = () => props.columns.filter((column) => column.hideable !== false);

  return (
    <div
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-record-list", props.class]}
      onFocusIn={(event) => {
        returnTo = null;
        focus.enter(event);
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.leave();
        callHandler(props.onFocusOut, event);
      }}
    >
      <Show when={views().length > 0}>
        <div class="culmen-record-list__views">
          <ToggleGroup
            class="culmen-record-list__saved"
            aria-label={t("recordList.views")}
            value={saved() ? [saved()!.id] : []}
            deselectable={false}
            onValueChange={([id], details) => {
              if (id !== undefined) change(recordView(views(), id), details);
            }}
          >
            <For each={views()} keyed={({ id }) => id}>
              {(entry) => (
                <Toggle value={entry().id} size="sm">
                  {entry().label}
                </Toggle>
              )}
            </For>
          </ToggleGroup>
          <Show when={isChanged()}>
            <div class="culmen-record-list__changed">
              <span>{t("recordList.viewChanged")}</span>
              <Show when={props.onViewsChange && saved()}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(event) => {
                    pressView();
                    props.onViewsChange?.(
                      saveRecordView(views(), view()),
                      changeFrom("save-press", event),
                    );
                  }}
                >
                  {t("recordList.saveView")}
                </Button>
              </Show>
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  pressView();
                  reset(event);
                }}
              >
                {t("recordList.resetView")}
              </Button>
            </div>
          </Show>
        </div>
      </Show>
      <Show when={props.searchKeys || props.groupings || props.fields || props.grid}>
        <div class="culmen-record-list__toolbar">
          <Show when={props.searchKeys}>
            <SearchBox
              view={view().view}
              query={view().query}
              wait={props.source ? searchWait : 0}
              onSearch={(query, details) => change({ query }, details)}
            />
          </Show>
          <Show when={props.groupings}>
            {(groupings) => (
              <NativeSelect
                class="culmen-record-list__groups"
                label={<span class="culmen-visually-hidden">{t("recordList.groups")}</span>}
                size="sm"
                value={view().groupBy ?? ""}
                items={[
                  { value: "", label: t("recordList.noGroup") },
                  ...groupings().map((key) => ({
                    value: key,
                    label: t("recordList.groupBy", {
                      column: props.columns.find((column) => column.key === key)?.header ?? key,
                    }),
                  })),
                ]}
                onValueChange={(groupBy, details) => change({ groupBy: groupBy || null }, details)}
              />
            )}
          </Show>
          <Show when={props.fields}>
            {(fields) => (
              <FilterBar
                class="culmen-record-list__filters"
                fields={fields()}
                filters={view().filters}
                resultCount={total() ?? undefined}
                onFiltersChange={(next, details) => change({ filters: next }, details)}
              />
            )}
          </Show>
          <Show when={props.grid && hideable().length > 0}>
            <button
              {...columnMenu.trigger}
              ref={columnsButton}
              class="culmen-button culmen-record-list__columns"
              type="button"
              data-variant="outline"
              data-size="sm"
            >
              <Icon icon={columnsIcon} size="sm" decorative />
              {t("recordList.columns")}
            </button>
            <Show when={columnMenu.loaded()} keyed>
              {({ ColumnMenu }) => (
                <ColumnMenu
                  anchor={columnsButton}
                  open={columnMenu.open()}
                  onClose={columnMenu.close}
                  label={t("recordList.columns")}
                  columns={hideable()}
                  shown={gridColumns().map(({ key }) => key)}
                  onShow={(key, isShown, details) =>
                    change(
                      { hiddenColumns: toggleColumn(newest().hiddenColumns, key, isShown) },
                      details,
                    )
                  }
                />
              )}
            </Show>
          </Show>
        </div>
      </Show>
      {bulk.notice()}
      <LoadState
        ref={(element: HTMLDivElement) => (region = element)}
        class="culmen-record-list__rows"
        label={props.label}
        status={shown().status}
        empty={shown().empty}
        filtered={emptyKind() === "no-match"}
        emptyState={props.empty}
        onRetry={retry()}
      >
        {props.grid ? props.children(boundGrid) : props.children(boundTable)}
      </LoadState>
      <Show when={shown().empty && emptyKind() === "no-match"}>
        <div class="culmen-record-list__no-match">
          <Show when={view().query.trim() !== ""}>
            <Button
              variant="outline"
              onClick={(event) => {
                root.querySelector<HTMLElement>(".culmen-record-list__search input")?.focus();
                change({ query: "" }, changeFrom("clear-press", event));
              }}
            >
              {t("recordList.clearSearch")}
            </Button>
          </Show>
          <Show when={isChanged()}>
            <Button variant="outline" onClick={reset}>
              {t("recordList.resetView")}
            </Button>
          </Show>
        </div>
      </Show>
    </div>
  );
}
