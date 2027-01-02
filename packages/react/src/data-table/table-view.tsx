"use client";

import { announce, dataTableMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { columnValue, isRowChecked, openRows, sortChoices } from "@culmen/core/data-table";
import { columnsIcon } from "@culmen/icons";
import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { List, Root as Pages } from "../pagination/pagination.tsx";
import { present } from "../present.ts";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { useSpeaker } from "../speak.ts";
import { Body, Caption, Cell, Foot, Head, Header, Root, Row } from "../table/table.tsx";
import { mergeRefs } from "../refs.ts";
import { sameProps } from "../use-kept.ts";
import { ColumnHeader } from "./column-header.tsx";
import { DataRow } from "./data-row.tsx";
import { ExportControl } from "../export-control.tsx";
import { FoldedRow } from "./folded-row.tsx";
import { SortBy } from "./sort-by.tsx";
import type { TableEngine, TableShown } from "./table-engine.ts";
import type { DataTableColumnProps, DataTableOptions, DataTableProps } from "./types.ts";
import { useColumnArrangement } from "./use-column-arrangement.ts";
import { useNarrow } from "./use-narrow.ts";

const KeptHeader = memo(ColumnHeader, sameProps);
const KeptRow = memo(DataRow, sameProps) as typeof DataRow;

const options: Record<keyof DataTableOptions<object>, true> = {
  density: true,
  stickyHeader: true,
  selectable: true,
  loading: true,
  selectAllRows: true,
  caption: true,
  data: true,
  columns: true,
  getRowId: true,
  getSubRows: true,
  sort: true,
  defaultSort: true,
  page: true,
  defaultPage: true,
  pageSize: true,
  defaultPageSize: true,
  pageSizes: true,
  selection: true,
  defaultSelection: true,
  manual: true,
  rowCount: true,
  totals: true,
  filters: true,
  groupBy: true,
  hiddenColumns: true,
  defaultHiddenColumns: true,
  columnChoice: true,
  toolbar: true,
  bulkActions: true,
  allRowsSelected: true,
  defaultAllRowsSelected: true,
  onAllRowsSelectedChange: true,
  empty: true,
  rowLabel: true,
  rowDetail: true,
  rowExpandable: true,
  expanded: true,
  defaultExpanded: true,
  onExpandedChange: true,
  onSortChange: true,
  onSelectionChange: true,
  onPageChange: true,
  onPageSizeChange: true,
  onHiddenColumnsChange: true,
  columnResize: true,
  columnMove: true,
  columnOrder: true,
  defaultColumnOrder: true,
  columnWidths: true,
  defaultColumnWidths: true,
  onColumnOrderChange: true,
  onColumnWidthsChange: true,
  exportFormats: true,
  exportName: true,
  exportLimit: true,
  onExport: true,
  exportRows: true,
};

const attributesOf = <T extends object>(props: DataTableProps<T>) =>
  Object.fromEntries(Object.entries(props).filter(([name]) => !(name in options))) as Omit<
    DataTableProps<T>,
    keyof typeof options
  >;

const count = (length: number) => Array.from({ length }, (_, index) => index);

const loadColumnMenu = () => import("./column-menu.tsx");

export function TableView<T extends object>({
  shown,
  engine,
}: {
  shown: TableShown<T>;
  engine: TableEngine<T>;
}) {
  const { t } = useMessages(dataTableMessages);
  const { props, ids, sort, isEveryRow, rows, total } = shown;
  const { selectable = false, stickyHeader = false, loading = false, manual = false } = props;
  const { columnMove = false, columnResize = false } = props;
  const { bulkActions, rowDetail, totals = {}, groupBy } = props;

  const said = useRef("");
  const status = useSpeaker<HTMLDivElement>(
    () => ({ level: "quiet" }),
    () => {
      if (shown.status === said.current) return "";
      said.current = shown.status;
      return shown.status;
    },
  );
  const loadingText = t("dataTable.loading");
  useLayoutEffect(() => {
    if (loading) announce(loadingText, { level: "quiet", topic: engine });
  }, [engine, loading, loadingText]);

  const columnsButton = useRef<HTMLButtonElement>(null);
  const columnMenu = useLazyMenu(columnsButton, loadColumnMenu);
  const expanded = new Set(shown.expanded);
  const isNested = props.getSubRows !== undefined;
  const hasDetailColumn = Boolean(rowDetail) && !isNested;
  const leading = (hasDetailColumn ? 1 : 0) + (selectable ? 1 : 0);
  const root = useRef<HTMLDivElement>(null);
  const { ref } = props;
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const folds = props.columns.some(({ essential }) => essential);
  const isNarrow = useNarrow(root, folds);
  const arrangement = useColumnArrangement(shown, engine, leading, isNarrow);
  const { columns, folded, layout } = arrangement;
  const width = columns.length + leading;

  const hasTotal = ({ key, total: sum }: DataTableColumnProps<T>) =>
    key in totals || (!manual && sum !== undefined);
  const totalOf = ({ key, total: sum }: DataTableColumnProps<T>) =>
    key in totals ? totals[key] : manual ? undefined : sum?.(shown.counted);
  const firstTotal = columns.findIndex(hasTotal);
  const foldedTotals = folded.filter(hasTotal);
  const labelled = firstTotal < 0 ? columns.length : Math.max(firstTotal, 1);

  const pageBox = useRef<HTMLInputElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (pageBox.current) pageBox.current.indeterminate = shown.isMixed;
  });
  const bulk = useCallback(
    (bar: HTMLDivElement) => () => {
      if (!bar.contains(document.activeElement)) return;
      queueMicrotask(() => {
        if (document.activeElement === document.body) pageBox.current?.focus();
      });
    },
    [],
  );

  const selectAll = ({ nativeEvent }: MouseEvent) => {
    const { offersAllRows } = engine.selectAll(changeFrom("select-all-rows-press", nativeEvent));
    if (!offersAllRows) clear.current?.focus();
  };
  const selectAllButton = shown.offersAllRows && (
    <Button
      className="culmen-data-table__select-all-rows"
      variant="ghost"
      size="sm"
      onClick={selectAll}
    >
      {t("dataTable.selectAllRows", { count: total })}
    </Button>
  );

  const groupLabel = (row: T | undefined) => {
    if (!groupBy || !row) return null;
    const column = props.columns.find(({ key }) => key === groupBy);
    const value = columnValue(row, groupBy, column);
    if (value === null || value === undefined || value === "") return t("dataTable.noGroup");
    return column?.cell?.(row) ?? String(value);
  };

  const selectedCount = isEveryRow
    ? props.rowCount === undefined
      ? ids.length
      : total
    : ids.length;
  const exportFormats =
    manual && !props.exportRows && !props.onExport ? [] : (props.exportFormats ?? []);
  const canExport = exportFormats.length > 0;
  const sortsByFold = folded.some(({ sortable }) => sortable);
  const hasToolbar = present(props.toolbar) || props.columnChoice || canExport || sortsByFold;

  const pageSizes = [...new Set([...(props.pageSizes ?? []), shown.pageSize])].toSorted(
    (a, b) => a - b,
  );

  return (
    <div
      {...attributesOf(props)}
      ref={attach}
      className={classes("culmen-data-table", props.className)}
      data-folds={folds ? "" : undefined}
      data-narrow={isNarrow ? "" : undefined}
      data-selectable={selectable ? "" : undefined}
    >
      {hasToolbar && (
        <div className="culmen-data-table__toolbar">
          <div className="culmen-data-table__tools">{props.toolbar}</div>
          {sortsByFold && (
            <SortBy
              choice={sortChoices(arrangement.ordered, arrangement.visible, sort)}
              onSort={engine.sortBy}
            />
          )}
          {props.columnChoice && (
            <>
              <button
                {...columnMenu.trigger}
                ref={columnsButton}
                className="culmen-button culmen-data-table__columns"
                type="button"
                data-variant="outline"
                data-size="sm"
              >
                <Icon icon={columnsIcon} size="sm" decorative />
                {t("dataTable.columns")}
              </button>
              {columnMenu.loaded && (
                <columnMenu.loaded.ColumnMenu
                  anchor={columnMenu.loaded.anchor}
                  focus={columnMenu.open}
                  onClose={columnMenu.close}
                  label={t("dataTable.columns")}
                  columns={arrangement.ordered.filter(({ hideable }) => hideable !== false)}
                  shown={arrangement.visible.map(({ key }) => key)}
                  onShow={engine.showColumn}
                />
              )}
            </>
          )}
          {canExport && (
            <ExportControl
              block="culmen-data-table"
              formats={exportFormats}
              selected={selectedCount || null}
              limit={props.exportLimit}
              request={(format, wanted) =>
                engine.requestExport(format, wanted, arrangement.visible)
              }
              table={engine.exportTable}
              onExport={engine.askExport}
              say={engine.say}
            />
          )}
        </div>
      )}
      <div
        className="culmen-data-table__scroll"
        {...(stickyHeader ? {} : { role: "group", "aria-label": props.caption, tabIndex: 0 })}
      >
        <Root
          className="culmen-data-table__table"
          density={props.density ?? "comfortable"}
          stickyHeader={stickyHeader}
          aria-busy={loading || undefined}
          data-resizable={layout ? "" : undefined}
          style={
            layout ? ({ "--culmen-data-table-width": layout.table } as CSSProperties) : undefined
          }
        >
          <Caption>{props.caption}</Caption>
          {layout && (
            <colgroup>
              {layout.columns.map((inlineSize, index) => (
                <col key={index} style={{ inlineSize }} />
              ))}
            </colgroup>
          )}
          <Head>
            <Row>
              {hasDetailColumn && (
                <Header className="culmen-data-table__expand-column">
                  <span className="culmen-visually-hidden">{t("dataTable.details")}</span>
                </Header>
              )}
              {selectable && (
                <Header>
                  <input
                    ref={pageBox}
                    className="culmen-checkbox__input culmen-data-table__select"
                    type="checkbox"
                    aria-label={t("dataTable.selectAll")}
                    checked={shown.isPageSelected}
                    onChange={({ currentTarget, nativeEvent }) => {
                      const { isMixed } = engine.togglePage(
                        currentTarget.checked,
                        changeFrom("select-all-press", nativeEvent),
                      );
                      currentTarget.indeterminate = isMixed;
                    }}
                  />
                </Header>
              )}
              {columns.map(({ key, header, align, nowrap, sortable, movable, resizable }) => (
                <KeptHeader
                  key={key}
                  id={key}
                  header={header}
                  align={align}
                  nowrap={nowrap ?? false}
                  sortable={sortable ?? false}
                  direction={sort?.key === key ? sort.direction : undefined}
                  hasTools={columnMove || columnResize}
                  canMove={columnMove && movable !== false}
                  canResize={arrangement.canResize && resizable !== false}
                  mark={arrangement.markOf(key)}
                  isResizing={arrangement.isResizing(key)}
                  items={arrangement.itemsOf(key)}
                  onSort={engine.sort}
                  onAction={arrangement.act}
                  onMoveStart={arrangement.startMove}
                  onResizeStart={arrangement.startResize}
                  onReset={arrangement.resetWidth}
                />
              ))}
            </Row>
          </Head>
          {shown.groups.map((group) => (
            <Body key={group.key}>
              {groupBy && group.rows.length > 0 && (
                <Row className="culmen-data-table__group">
                  <Header scope="rowgroup" colSpan={width}>
                    {groupLabel(group.rows[0]?.original)}
                    {group.count !== null && (
                      <span className="culmen-data-table__group-count">{group.count}</span>
                    )}
                  </Header>
                </Row>
              )}
              {openRows(group.rows, expanded).map((row) => (
                <KeptRow
                  key={row.id}
                  id={row.id}
                  row={row.original}
                  level={isNested ? row.depth + 1 : undefined}
                  hasRows={row.subRows.length > 0}
                  labelKey={props.columns[0]!.key}
                  width={width}
                  columns={columns}
                  folded={folded}
                  rowLabel={props.rowLabel}
                  rowDetail={rowDetail}
                  rowExpandable={props.rowExpandable}
                  selectable={selectable}
                  checked={isEveryRow || isRowChecked(row)}
                  isOpen={expanded.has(row.id)}
                  engine={engine}
                />
              ))}
              {group.rows.length === 0 &&
                (loading ? (
                  count(shown.pageSize).map((index) => (
                    <Row key={index} className="culmen-data-table__skeleton-row" aria-hidden="true">
                      {count(leading).map((place) => (
                        <Cell key={place} />
                      ))}
                      {columns.map(({ key, align }) => (
                        <Cell key={key} align={align}>
                          <Skeleton shape="text" />
                        </Cell>
                      ))}
                    </Row>
                  ))
                ) : (
                  <Row>
                    <Cell className="culmen-data-table__empty" colSpan={width}>
                      {props.empty ?? t("dataTable.empty")}
                    </Cell>
                  </Row>
                ))}
            </Body>
          ))}
          {(firstTotal >= 0 || foldedTotals.length > 0) && rows.length > 0 && (
            <Foot>
              <Row className="culmen-data-table__totals">
                <Header scope="row" colSpan={leading + labelled}>
                  {t("dataTable.total")}
                  {firstTotal === 0 && (
                    <>
                      {" "}
                      <span className="culmen-data-table__total-value">{totalOf(columns[0]!)}</span>
                    </>
                  )}
                </Header>
                {columns.slice(labelled).map((column) => (
                  <Cell key={column.key} align={column.align}>
                    {totalOf(column)}
                  </Cell>
                ))}
              </Row>
              {foldedTotals.length > 0 && (
                <FoldedRow
                  className="culmen-data-table__totals"
                  width={width}
                  fields={foldedTotals.map((column) => ({
                    key: column.key,
                    header: column.header,
                    nowrap: column.nowrap,
                    content: totalOf(column),
                  }))}
                />
              )}
            </Foot>
          )}
        </Root>
      </div>
      {selectable && bulkActions && (ids.length > 0 || isEveryRow) && (
        <div
          ref={bulk}
          className="culmen-data-table__bulk"
          role="group"
          aria-label={t("dataTable.bulk")}
        >
          <span className="culmen-data-table__bulk-count">
            {shown.notShown === 0
              ? t("dataTable.selectedCount", { count: selectedCount })
              : t("dataTable.selectedHidden", { count: selectedCount, hidden: shown.notShown })}
          </span>
          {selectAllButton}
          {bulkActions(ids, isEveryRow)}
          <Button
            ref={clear}
            className="culmen-data-table__bulk-clear"
            variant="ghost"
            size="sm"
            onClick={({ nativeEvent }) => engine.clear(changeFrom("clear-press", nativeEvent))}
          >
            {t("dataTable.clearSelection")}
          </Button>
        </div>
      )}
      <div className="culmen-data-table__footer">
        {selectable && (
          <>
            <span className="culmen-data-table__count">
              {t("dataTable.selected", {
                count: isEveryRow ? total : ids.length - shown.notShown,
                total,
              })}
            </span>
            {!bulkActions && selectAllButton}
            {!bulkActions && props.selectAllRows && shown.hasAllRows && (
              <Button
                ref={clear}
                className="culmen-data-table__count-clear"
                variant="ghost"
                size="sm"
                onClick={({ nativeEvent }) => {
                  const { hasAllRows } = engine.clear(changeFrom("clear-press", nativeEvent));
                  if (!hasAllRows) pageBox.current?.focus();
                }}
              >
                {t("dataTable.clearSelection")}
              </Button>
            )}
          </>
        )}
        {props.pageSizes && (
          <label className="culmen-data-table__page-size">
            {t("dataTable.rowsPerPage")}
            <span
              className="culmen-native-select"
              data-size="sm"
              data-choices={pageSizes.join("\n")}
            >
              <select
                className="culmen-native-select__input"
                value={shown.pageSize}
                onChange={({ currentTarget, nativeEvent }) =>
                  engine.resize(Number(currentTarget.value), changeFrom("item-press", nativeEvent))
                }
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </span>
          </label>
        )}
        <Pages page={shown.page} pageCount={shown.pageCount} onPageChange={engine.goTo}>
          <List />
        </Pages>
      </div>
      <div className="culmen-data-table__status" aria-live="polite" ref={status}>
        {shown.status}
        {loading && <span>{loadingText}</span>}
      </div>
    </div>
  );
}
