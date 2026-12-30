"use client";

import { columnsMessages, dataGridMessages } from "@culmen/core";
import {
  columnLayout,
  createCellText,
  createGridPresence,
  headerRow,
  headerRows,
  insetProperties,
  insetValues,
  noGridPeople,
  peopleInCell,
  peopleInRow,
  rowAt,
  shownWidths,
  stagedCount,
  type ColumnMenu,
} from "@culmen/core/engines/grid";
import type { ExportFormat } from "@culmen/core/engines/export";
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { ExportControl } from "../export-control.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { useReferenceSurface } from "../references.ts";
import { useSpeaker } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import { CellEditor } from "./cell-editor.tsx";
import { GridHead } from "./grid-head.tsx";
import { GroupLine, Line } from "./grid-line.tsx";
import { createGridView, toSorts } from "./grid-view.ts";
import type { DataGridProps } from "./types.ts";

const noFormats: readonly ExportFormat[] = [];

const messages = { ...dataGridMessages, ...columnsMessages };

const neverChanges = () => () => undefined;

const readNobody = () => noGridPeople;

const loadMenu = () => import("./data-grid-menu.tsx");

const insetFrom = (side: "start" | "end", size: string | undefined): CSSProperties =>
  side === "start" ? { insetInlineStart: size } : { insetInlineEnd: size };

const KeptHead = memo(GridHead) as typeof GridHead;
const KeptLine = memo(Line) as typeof Line;
const KeptGroupLine = memo(GroupLine);

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

export function DataGrid<T extends object>({
  "aria-label": label,
  source,
  columns: givenColumns,
  density = "comfortable",
  columnResize = false,
  columnMove = false,
  columnOrder: givenOrder,
  defaultColumnOrder,
  columnWidths: givenWidths,
  defaultColumnWidths,
  sort,
  defaultSort,
  filters: givenFilters,
  defaultFilters,
  groupBy,
  collapsedGroups: givenCollapsed,
  defaultCollapsedGroups,
  staged,
  isOutline = false,
  empty,
  toolbar,
  exportFormats = noFormats,
  exportName = label,
  exportLimit,
  onSortChange,
  onColumnOrderChange,
  onColumnWidthsChange,
  onCollapsedGroupsChange,
  onCellsChange,
  onExport,
  people,
  surface,
  references,
  onRefer,
  className,
  style,
  ...rest
}: DataGridProps<T>) {
  const { t, locale } = useMessages(messages);
  const messageId = useId();
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const wantedColumns = useKept(givenColumns);
  const columnOrder = useKept(givenOrder);
  const columnWidths = useKept(givenWidths);
  const sorts = useKept(toSorts(sort));
  const filters = useKept(givenFilters);
  const collapsedGroups = useKept(givenCollapsed);
  const settings = useMemo(
    () => ({
      source,
      columns: wantedColumns,
      columnOrder,
      columnWidths,
      sorts,
      filters,
      groupBy,
      collapsedGroups,
      staged,
    }),
    [
      source,
      wantedColumns,
      columnOrder,
      columnWidths,
      sorts,
      filters,
      groupBy,
      collapsedGroups,
      staged,
    ],
  );
  const input = {
    t,
    locale,
    surface,
    onRefer,
    columnResize,
    columnMove,
    onSortChange,
    onColumnOrderChange,
    onColumnWidthsChange,
    onCollapsedGroupsChange,
    onCellsChange,
  };

  const [isInside, setInside] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false);
  const [LoadedMenu, setLoadedMenu] = useState<LoadedMenu>();
  const [menu, setMenu] = useState<{
    anchor: HTMLElement;
    column: ColumnMenu | null;
    open: boolean;
  }>();
  const closeMenu = () => setMenu((last) => last && { ...last, open: false });
  const [view] = useState(() =>
    createGridView(
      settings,
      input,
      {
        defaultSort,
        defaultFilters,
        defaultCollapsedGroups,
        defaultColumnOrder,
        defaultColumnWidths,
      },
      {
        setInside,
        setAlignEnd,
        openMenu: (anchor, column) => {
          setMenu({ anchor, column, open: true });
          loadMenu().then(setLoadedMenu, (error: unknown) => {
            setMenu(undefined);
            throw error;
          });
        },
      },
    ),
  );
  const { grid } = view;
  const { state, range, cellProblem, labelOf } = useSyncExternalStore(
    grid.subscribe,
    view.read,
    view.read,
  );

  const viewport = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => view.follow(settings, input));
  useLayoutEffect(
    () => view.connect({ viewport: viewport.current!, head: head.current!, rows: rows.current! }),
    [view],
  );
  useLayoutEffect(() => view.settle(state), [view, state]);
  useReferenceSurface(surface, references, view.reference);

  const { columns, span, shownRows, active, editor, lines, total } = state;
  const presence = useMemo(() => people && createGridPresence(people), [people]);
  const there = useSyncExternalStore(
    presence ? presence.subscribe : neverChanges,
    presence ? presence.read : readNobody,
    readNobody,
  );
  const activeRow = rowAt(state.blocks, lines.rowAt(active.row) ?? -1)?.id;
  useEffect(
    () =>
      presence?.moveTo(isInside ? { line: active.row, column: active.key, row: activeRow } : null),
    [presence, isInside, active.row, active.key, activeRow],
  );
  useEffect(() => () => presence?.moveTo(null), [presence]);
  const describe = useMemo(() => (names: string) => t("dataGrid.here", { names }), [t]);
  const here = peopleInCell(peopleInRow(there, activeRow), active.key);
  const textOf = useMemo(() => createCellText(locale), [locale]);
  const { columnDrag, columnWidths: keptWidths } = state;
  const layout = useMemo(
    () => columnLayout(columns, shownWidths(keptWidths, columnDrag)),
    [columns, keptWidths, columnDrag],
  );
  const fixedInsets = columnResize ? null : layout.insets;
  const insets = useMemo(() => {
    const values = fixedInsets ?? insetValues(columns);
    return new Map<string, CSSProperties>(
      columns.flatMap(({ key, pin }) => (pin ? [[key, insetFrom(pin, values.get(key))]] : [])),
    );
  }, [columns, fixedInsets]);
  const drop = columnDrag?.kind === "move" ? columnDrag : undefined;
  const firstRow = headerRows(columns) + 1;
  const referredRows = useMemo(() => new Set(state.referred?.rows), [state.referred]);
  const waiting = stagedCount(state.stagedCells);
  const openProblem = editor?.problem ?? null;
  const problem = !editor
    ? cellProblem
    : openProblem === null
      ? null
      : { ...active, status: "invalid" as const, message: openProblem };
  const layerCell = editor ?? problem;
  const layerAt = layerCell ? columns.findIndex(({ key }) => key === layerCell.key) : -1;
  const layerColumn = columns[layerAt];
  const isActiveDrawn =
    active.row === headerRow || (active.row >= span.start && active.row < span.start + span.count);
  const canRefer = onRefer !== undefined && surface !== undefined;
  const canExport = exportFormats.length > 0;
  const small = { size: "sm", variant: "outline" } as const;

  const drawLine = (index: number, slot: number) => {
    const rowIndex = index + firstRow;
    const isActive = active.row === index;
    const group = lines.groupAt(index);
    if (group)
      return (
        <KeptGroupLine
          key={slot}
          rowIndex={rowIndex}
          columnCount={columns.length}
          label={labelOf(group)}
          count={
            group.count === null ? undefined : new Intl.NumberFormat(locale).format(group.count)
          }
          isOpen={!state.collapsedGroups.includes(group.key)}
          isActive={isActive}
        />
      );
    const row = rowAt(state.blocks, lines.rowAt(index) ?? -1);
    const isSelected = range && index >= range.top && index <= range.bottom;
    const isReferred = row !== undefined && referredRows.has(row.id);
    return (
      <KeptLine
        key={slot}
        columns={columns}
        insets={insets}
        row={row}
        rowIndex={rowIndex}
        drafts={row && state.drafts.get(row.id)}
        staged={row && state.stagedCells.get(row.id)}
        activeKey={isActive ? active.key : undefined}
        messageId={isActive && problem ? messageId : undefined}
        selectedFrom={isSelected ? range.left : -1}
        selectedTo={isSelected ? range.right : -1}
        isReferred={isReferred}
        referredColumns={isReferred ? state.referred?.columns : undefined}
        others={peopleInRow(there, row?.id)}
        describe={describe}
        isEditable={grid.isEditable}
        textOf={textOf}
      />
    );
  };

  return (
    <div
      {...rest}
      className={classes("culmen-data-grid", className)}
      data-density={density}
      style={
        {
          ...style,
          "--culmen-data-grid-columns": layout.template,
          "--culmen-data-grid-width": layout.width,
          "--culmen-data-grid-pinned": layout.pinned,
          ...(columnResize && insetProperties(columns, layout)),
        } as CSSProperties
      }
    >
      {(present(toolbar) || canExport) && (
        <div className="culmen-data-grid__toolbar">
          {present(toolbar) && <div className="culmen-data-grid__tools">{toolbar}</div>}
          {canExport && (
            <ExportControl
              block="culmen-data-grid"
              formats={exportFormats}
              selected={range && grid.selectedRows()}
              limit={exportLimit}
              request={(format, which) => grid.exportRequest(format, which, exportName)}
              table={grid.exportTable}
              onExport={onExport}
              say={grid.announce}
            />
          )}
        </div>
      )}
      <div
        ref={viewport}
        className="culmen-data-grid__viewport"
        role={isOutline ? "treegrid" : "grid"}
        aria-label={label}
        aria-rowcount={total === null ? -1 : lines.count + firstRow - 1}
        aria-colcount={columns.length}
        aria-multiselectable="true"
        aria-busy={state.loading ? "true" : undefined}
        tabIndex={isActiveDrawn ? -1 : 0}
        onKeyDown={({ nativeEvent }) => view.onKeyDown(nativeEvent)}
        onFocus={({ nativeEvent }) => view.onFocus(nativeEvent)}
        onBlur={({ nativeEvent }) => view.onBlur(nativeEvent)}
        onPointerDown={({ nativeEvent }) => view.onPointerDown(nativeEvent)}
        onMouseDown={({ nativeEvent }) => view.onMouseDown(nativeEvent)}
        onClick={({ nativeEvent }) => view.onClick(nativeEvent)}
        onDoubleClick={({ nativeEvent }) => view.onDoubleClick(nativeEvent)}
        onContextMenu={({ nativeEvent }) => view.onContextMenu(nativeEvent)}
      >
        <div ref={head} className="culmen-data-grid__head" role="rowgroup">
          <KeptHead
            columns={columns}
            insets={insets}
            sort={state.sorts[0]}
            activeKey={active.row === headerRow ? active.key : undefined}
            canMove={columnMove}
            canResize={columnResize}
            menuLabel={t("columns.options")}
            menuKey={menu?.open ? menu.column?.key : undefined}
            dragKind={columnDrag?.kind}
            dragKey={columnDrag?.key}
            dropKey={drop?.over}
            dropSide={drop?.side}
          />
        </div>
        <div
          className="culmen-data-grid__body"
          role="rowgroup"
          style={{ "--culmen-data-grid-rows": String(shownRows.count) } as CSSProperties}
        >
          <div
            ref={rows}
            className="culmen-data-grid__rows"
            role="presentation"
            style={{
              translate: `0 calc(${span.start - shownRows.skipped} * var(--culmen-data-grid-row-size))`,
            }}
          >
            {Array.from({ length: span.count }, (_, slot) => drawLine(span.start + slot, slot))}
          </div>
          {layerCell && layerColumn && (
            <div
              className="culmen-data-grid__layer"
              role="row"
              aria-rowindex={layerCell.row + firstRow}
              style={{
                translate: `0 calc(${layerCell.row - shownRows.skipped} * var(--culmen-data-grid-row-size))`,
              }}
            >
              <div
                className="culmen-data-grid__over"
                role="gridcell"
                aria-colindex={layerAt + 1}
                data-pin={layerColumn.pin}
                data-side={layerCell.row > span.start + span.count / 2 ? "top" : "bottom"}
                data-align={alignEnd ? "end" : "start"}
                style={{ gridColumn: layerAt + 1, ...insets.get(layerColumn.key) }}
              >
                {editor && (
                  <CellEditor
                    key={`${editor.record.id}-${editor.key}`}
                    column={layerColumn}
                    text={editor.text}
                    problem={openProblem === null ? undefined : messageId}
                    people={here && describe(here.names)}
                    onType={grid.type}
                  />
                )}
                {problem && (
                  <div className="culmen-data-grid__problem" data-status={problem.status}>
                    <span id={messageId} className="culmen-data-grid__message">
                      {[problem.message, here && describe(here.names)].filter(Boolean).join(" ")}
                    </span>
                    {problem.status !== "invalid" && (
                      <span className="culmen-data-grid__choices">
                        {problem.status === "conflict" && (
                          <Button {...small} onClick={() => view.act(grid.keepMine)}>
                            {t("dataGrid.keepMine")}
                          </Button>
                        )}
                        {problem.status === "unsaved" && (
                          <Button {...small} onClick={() => view.act(grid.tryAgain)}>
                            {t("dataGrid.tryAgain")}
                          </Button>
                        )}
                        {problem.status === "staged" ? (
                          <>
                            <Button {...small} onClick={() => view.act(grid.keepChange)}>
                              {t("dataGrid.keep")}
                            </Button>
                            <Button {...small} onClick={() => view.act(grid.undoChange)}>
                              {t("dataGrid.undo")}
                            </Button>
                          </>
                        ) : (
                          <Button {...small} onClick={() => view.act(grid.discard)}>
                            {t(
                              problem.status === "conflict"
                                ? "dataGrid.takeTheirs"
                                : "dataGrid.discard",
                            )}
                          </Button>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {canRefer && (
        <div className="culmen-data-grid__refer">
          <Button
            {...small}
            disabled={lines.rowAt(active.row) === undefined}
            onClick={({ nativeEvent }) => view.refer("cells", nativeEvent)}
          >
            {t(range ? "dataGrid.referCells" : "dataGrid.refer")}
          </Button>
        </div>
      )}
      {total === 0 && lines.count === 0 && !state.loading && (
        <div className="culmen-data-grid__empty">{empty ?? t("dataGrid.empty")}</div>
      )}
      {waiting > 0 && (
        <div className="culmen-data-grid__staged">
          <span>{t("dataGrid.stagedCount", { count: waiting })}</span>
          <span className="culmen-data-grid__choices">
            <Button
              size="sm"
              variant="ghost"
              onClick={({ nativeEvent }) => void view.showNextStaged(nativeEvent)}
            >
              {t("dataGrid.showNext")}
            </Button>
            <Button {...small} onClick={() => view.act(grid.keepChanges)}>
              {t("dataGrid.keepAll")}
            </Button>
            <Button {...small} onClick={() => view.act(grid.undoChanges)}>
              {t("dataGrid.undoAll")}
            </Button>
          </span>
        </div>
      )}
      {state.notice && <div className="culmen-data-grid__notice">{state.notice}</div>}
      {state.failure && (
        <div className="culmen-data-grid__failure">
          <span>{t("dataGrid.loadFailed")}</span>
          <Button {...small} onClick={() => grid.reload()}>
            {t("dataGrid.tryAgain")}
          </Button>
        </div>
      )}
      <div className="culmen-data-grid__status" aria-live="polite" ref={speaker}>
        {state.announcement}
      </div>
      {LoadedMenu && menu && (
        <LoadedMenu.DataGridMenu
          anchor={menu.anchor}
          open={menu.open}
          isRange={range !== null}
          isManyRows={range !== null && range.top !== range.bottom}
          column={menu.column}
          finalFocus={() => view.headerOf(menu.column)}
          onRefer={view.refer}
          onColumnAction={(action, event) => view.actOnColumn(menu.column, action, event)}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
