"use client";

import { createChange, recordListMessages, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { toggleColumn, type DataTableSort } from "@culmen/core/data-table";
import {
  changeRecordView,
  countRecords,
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
  type RecordView,
  type SavedRecordView,
} from "@culmen/core/engines/records";
import { columnsIcon } from "@culmen/icons";
import {
  memo,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import type { DataGridColumnProps } from "../data-grid/types.ts";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { useFocusReturn } from "../focus-return.ts";
import { Icon } from "../icon/icon.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { useKept, useKeptCallback } from "../use-kept.ts";
import { RunActions, RunNotice } from "./run-parts.tsx";
import { SearchBox } from "./search-box.tsx";
import type {
  BoundGridProps,
  BoundTableProps,
  RecordListProps,
  RecordListTableOptions,
} from "./types.ts";
import { useBulk } from "./use-bulk.ts";
import { useRecordRows } from "./use-record-rows.ts";

const searchWait = 300;

const loadColumnMenu = () => import("../data-table/column-menu.tsx");

const KeptSearch = memo(SearchBox);

const noViews: readonly SavedRecordView[] = [];

const options: Record<keyof RecordListTableOptions<object>, true> = {
  grid: true,
  columns: true,
  getRowId: true,
  rows: true,
  source: true,
  label: true,
  views: true,
  onViewsChange: true,
  view: true,
  defaultView: true,
  onViewChange: true,
  fields: true,
  searchKeys: true,
  groupings: true,
  empty: true,
  loading: true,
  loadFailed: true,
  outdated: true,
  onRetry: true,
  selection: true,
  defaultSelection: true,
  onSelectionChange: true,
  actions: true,
  children: true,
  className: true,
};

const attributesOf = <T extends object>(props: RecordListProps<T>) =>
  Object.fromEntries(Object.entries(props).filter(([name]) => !(name in options))) as Omit<
    RecordListProps<T>,
    keyof typeof options
  >;

export function RecordList<T extends object>({ ref, ...given }: RecordListProps<T>) {
  const props = given as RecordListProps<T>;
  const { label, defaultView, onViewsChange, fields, searchKeys, groupings, empty, columns } =
    props;
  const { t } = useMessages(recordListMessages);
  const table = props.grid ? undefined : props;
  const isGrid = props.grid === true;
  const { source } = props;
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);

  const views = props.views ?? noViews;
  const base = views.length === 0 ? defaultView : undefined;
  const [ownView, setOwnView] = useState(() => defaultView ?? recordView(views));
  const view = useKept(props.view ?? ownView);
  const { sorts, groupBy, page, pageSize, hiddenColumns, columnOrder, columnWidths } = view;
  const saved = views.find(({ id }) => id === view.view);
  const isChanged = isRecordViewChanged(view, views, base);

  const sent = useRef<readonly RecordView[]>([]);
  useLayoutEffect(() => {
    sent.current = sentAfter(sent.current, view) ?? [];
  }, [view]);
  const newest = () => sent.current.at(-1) ?? view;
  const change = useKeptCallback((patch: Partial<RecordView>, details: ChangeDetails) => {
    const before = sent.current;
    const from = newest();
    const next = changeRecordView(from, patch);
    if (next === from) return;
    sent.current = [...before, next];
    props.onViewChange?.(next, details);
    if (details.canceled) sent.current = before;
    else setOwnView(next);
  });
  const goToPage = (last: number, from: number) => {
    if (newest().page === from) change({ page: last }, createChange("data-change"));
  };

  const filters = useKept(recordFilters(view, searchKeys ?? []));
  const { loaded, retry, refresh } = useRecordRows(
    source,
    isGrid ? { filters, sorts: [] } : { filters, sorts, groupBy },
    isGrid ? 1 : page,
    isGrid ? 0 : pageSize,
    (from, last) => goToPage(last, from),
  );
  const rows = source ? loaded.rows : (table?.rows ?? []);
  const { loading, failed, outdated } = source
    ? loaded
    : {
        loading: table?.loading ?? false,
        failed: table?.loadFailed ?? false,
        outdated: table?.outdated ?? false,
      };
  const total = source
    ? loaded.total
    : rows.length === 0 && (loading || failed)
      ? null
      : countRecords(rows, table?.columns ?? [], filters);
  const shownPage = recordPage(view, total);
  const toLastPage = useEffectEvent(goToPage);
  const lastPage = source || total === null || shownPage === page ? null : shownPage;
  useEffect(() => {
    if (lastPage !== null) toLastPage(lastPage, page);
  }, [lastPage, page]);

  const bulk = useBulk<T>(root, {
    list: table,
    rows,
    total,
    view,
    onEnd: () => {
      if (source && !source.subscribe) refresh();
    },
  });

  const kind =
    bulk.isRunning || (loading && !outdated) || (isGrid && failed)
      ? null
      : recordEmpty(view, total);
  const emptyKind = kind === "nothing-yet" && !present(empty) ? null : kind;
  const shown = recordLoad({
    hasRows: isGrid || rows.length > 0,
    loading: !isGrid && loading,
    failed: !isGrid && failed,
    outdated: !isGrid && outdated,
    empty: emptyKind,
  });

  const region = useRef<HTMLDivElement>(null);
  const pressedAction = useRef<HTMLElement>(null);
  const nextFocus = useRef<HTMLElement>(null);
  const target = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const pressed = pressedAction.current;
    const header =
      pressed && root.current!.querySelector<HTMLElement>('thead input[type="checkbox"]');
    const wanted = [nextFocus.current, pressed, header];
    target.current = wanted.find((element) => element?.isConnected) ?? region.current;
  });
  const focus = useFocusReturn(
    root,
    [isChanged, bulk.run?.status, shown.status, shown.empty].join(" "),
    target,
  );
  const goToView = () => {
    nextFocus.current = root.current!.querySelector(
      '.culmen-record-list__saved [aria-pressed="true"]',
    );
  };
  const reset = ({ nativeEvent }: MouseEvent) =>
    change(resetRecordView(newest(), views, base), changeFrom("reset-press", nativeEvent));

  const columnsButton = useRef<HTMLButtonElement>(null);
  const columnMenu = useLazyMenu(columnsButton, loadColumnMenu);
  const hideable = columns.filter((column) => column.hideable !== false);
  const gridColumns: readonly DataGridColumnProps<T>[] = props.grid
    ? props.columns.filter(({ key }) => !hiddenColumns.includes(key))
    : [];

  const title = saved ? t("recordList.inView", { list: label, view: saved.label }) : label;
  const moveColumns = useKeptCallback((moved: string[], details: ChangeDetails) =>
    change({ columnOrder: movedColumns(columns, newest().columnOrder, moved) }, details),
  );
  const arrangement = {
    filters,
    groupBy,
    sort: sorts[0] ?? null,
    columnOrder,
    columnWidths,
    onSortChange: (sort: DataTableSort | null, details: ChangeDetails) =>
      change({ sorts: sort ? [sort] : [] }, details),
    onColumnOrderChange: moveColumns,
    onColumnWidthsChange: (widths: Record<string, number>, details: ChangeDetails) =>
      change({ columnWidths: widths }, details),
  };
  const drawGrid = (
    from: NonNullable<typeof source>,
    draw: (grid: BoundGridProps<T>) => ReactNode,
  ) =>
    draw({
      ...arrangement,
      "aria-label": title,
      source: from,
      columns: gridColumns,
      empty: t("recordList.noMatch"),
    });
  const drawTable = (list: NonNullable<typeof table>) => {
    const { actions } = list;
    const bound: BoundTableProps<T> = {
      ...arrangement,
      caption: title,
      data: rows,
      columns: list.columns,
      getRowId: list.getRowId,
      page: shownPage,
      pageSize,
      manual: source !== undefined,
      rowCount: total ?? 0,
      loading: shown.isFirst,
      hiddenColumns,
      selectable: (actions ?? list.selection ?? list.onSelectionChange) !== undefined,
      selectAllRows: source === undefined,
      selection: bulk.selection,
      allRowsSelected: bulk.allRows,
      bulkActions:
        actions &&
        ((ids, allRows) => (
          <RunActions
            actions={actions}
            ids={ids}
            allRows={allRows}
            run={bulk.run}
            onStart={(action, chosen, every, pressed) => {
              pressedAction.current = pressed;
              bulk.start(action, chosen, every);
            }}
            onCancel={bulk.cancel}
          />
        )),
      onPageChange: (next, details) => change({ page: next }, details),
      onPageSizeChange: (size, details) => change({ pageSize: size }, details),
      onHiddenColumnsChange: (hidden, details) => change({ hiddenColumns: hidden }, details),
      onSelectionChange: bulk.select,
      onAllRowsSelectedChange: bulk.selectAllRows,
    };
    return list.children(bound);
  };

  const isEnded = bulk.run?.status === "failed" || bulk.run?.status === "canceled";

  return (
    <div
      {...attributesOf(props)}
      ref={attach}
      className={classes("culmen-record-list", props.className)}
      onFocus={(event) => {
        nextFocus.current = null;
        focus.enter(event);
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.leave();
        props.onBlur?.(event);
      }}
    >
      {views.length > 0 && (
        <div className="culmen-record-list__views">
          <ToggleGroup
            className="culmen-record-list__saved"
            aria-label={t("recordList.views")}
            value={saved ? [saved.id] : []}
            deselectable={false}
            onValueChange={([id], details) => {
              if (id !== undefined) change(recordView(views, id), details);
            }}
          >
            {views.map((entry) => (
              <Toggle key={entry.id} value={entry.id} size="sm">
                {entry.label}
              </Toggle>
            ))}
          </ToggleGroup>
          {isChanged && (
            <div className="culmen-record-list__changed">
              <span>{t("recordList.viewChanged")}</span>
              {onViewsChange && saved && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={({ nativeEvent }) => {
                    goToView();
                    onViewsChange(
                      saveRecordView(views, view),
                      changeFrom("save-press", nativeEvent),
                    );
                  }}
                >
                  {t("recordList.saveView")}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  goToView();
                  reset(event);
                }}
              >
                {t("recordList.resetView")}
              </Button>
            </div>
          )}
        </div>
      )}
      {(searchKeys || groupings || fields || isGrid) && (
        <div className="culmen-record-list__toolbar">
          {searchKeys && (
            <KeptSearch
              view={view.view}
              query={view.query}
              wait={source ? searchWait : 0}
              onSearch={(query, details) => change({ query }, details)}
            />
          )}
          {groupings && (
            <NativeSelect
              className="culmen-record-list__groups"
              label={<span className="culmen-visually-hidden">{t("recordList.groups")}</span>}
              size="sm"
              value={groupBy ?? ""}
              items={[
                { value: "", label: t("recordList.noGroup") },
                ...groupings.map((key) => ({
                  value: key,
                  label: t("recordList.groupBy", {
                    column: columns.find((column) => column.key === key)?.header ?? key,
                  }),
                })),
              ]}
              onValueChange={(key, details) => change({ groupBy: key || null }, details)}
            />
          )}
          {fields && (
            <FilterBar
              className="culmen-record-list__filters"
              fields={fields}
              filters={view.filters}
              resultCount={total ?? undefined}
              onFiltersChange={(next, details) => change({ filters: next }, details)}
            />
          )}
          {isGrid && hideable.length > 0 && (
            <>
              <button
                {...columnMenu.trigger}
                ref={columnsButton}
                className="culmen-button culmen-record-list__columns"
                type="button"
                data-variant="outline"
                data-size="sm"
              >
                <Icon icon={columnsIcon} size="sm" decorative />
                {t("recordList.columns")}
              </button>
              {columnMenu.loaded && (
                <columnMenu.loaded.ColumnMenu
                  anchor={columnMenu.loaded.anchor}
                  focus={columnMenu.open}
                  onClose={columnMenu.close}
                  label={t("recordList.columns")}
                  columns={hideable}
                  shown={gridColumns.map(({ key }) => key)}
                  onShow={(key, isShown, details) =>
                    change(
                      { hiddenColumns: toggleColumn(newest().hiddenColumns, key, isShown) },
                      details,
                    )
                  }
                />
              )}
            </>
          )}
        </div>
      )}
      {bulk.run && isEnded && (
        <RunNotice
          run={bulk.run}
          action={bulk.failedAction ?? ""}
          names={bulk.names}
          onDismiss={bulk.dismiss}
        />
      )}
      <LoadState
        ref={region}
        className="culmen-record-list__rows"
        label={label}
        status={shown.status}
        empty={shown.empty}
        filtered={emptyKind === "no-match"}
        emptyState={empty}
        onRetry={source ? retry : table?.onRetry}
      >
        {props.grid ? drawGrid(props.source, props.children) : drawTable(props)}
      </LoadState>
      {shown.empty && emptyKind === "no-match" && (
        <div className="culmen-record-list__no-match">
          {view.query.trim() !== "" && (
            <Button
              variant="outline"
              onClick={({ nativeEvent }) => {
                root.current
                  ?.querySelector<HTMLElement>(".culmen-record-list__search input")
                  ?.focus();
                change({ query: "" }, changeFrom("clear-press", nativeEvent));
              }}
            >
              {t("recordList.clearSearch")}
            </Button>
          )}
          {isChanged && (
            <Button variant="outline" onClick={reset}>
              {t("recordList.resetView")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
