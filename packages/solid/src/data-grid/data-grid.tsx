import {
  For,
  Repeat,
  Show,
  children,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  flush,
  omit,
  onCleanup,
  onSettled,
  untrack,
} from "solid-js";
import type { Component } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import {
  columnsMessages,
  createChange,
  dataGridMessages,
  isSafeUrl,
  keepEqual,
  takesText,
  type ChangeDetails,
  type Reference,
  type ReferenceProps,
  type SpecProps,
} from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import type { ExportFormat, ExportRequest } from "@culmen/core/engines/export";
import type { FilterRule } from "@culmen/core/filter";
import type { StagedChange, StagedChanges } from "@culmen/core/engines/operate";
import {
  cellStatus,
  cellValue,
  columnAlign,
  columnLayout,
  columnOptions,
  columnTitle,
  columnType,
  createCellText,
  createGrid,
  createGridPresence,
  hasColumnMenu,
  headerBands,
  headerRow,
  noGridPeople,
  peopleInCell,
  peopleInRow,
  insetProperties,
  insetValues,
  shownWidths,
  startColumnDrag,
  stagedCount,
  rowAt,
  type CellChange,
  type CellDraft,
  type ColumnDrag,
  type ColumnMenu,
  type ChangeMaker,
  type GridCell,
  type GridColumn,
  type GridEditor,
  type GridPlace,
  type GridRow,
  type RowSource,
} from "@culmen/core/engines/grid";
import type { SharedPeople } from "@culmen/core/engines/together";
import { measuredWidth, type ColumnAction } from "@culmen/core/engines/columns";
import type spec from "@culmen/core/specs/data-grid";
import { Button } from "../button/button.tsx";
import type { UrlLink } from "@culmen/core/url-state";
import { watchClipboard } from "@culmen/core/controls";
import { changeFrom } from "../change.ts";
import { ExportControl } from "../export-control.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createReferenceSurface } from "../references.ts";
import type { DataGridMenuProps } from "./data-grid-menu.tsx";
import { createSpeaker } from "../speaker.ts";

type DataGridSpecProps = SpecProps<typeof spec>;

export type { GridPlace };

export interface DataGridColumnProps<T extends object> extends GridColumn<T> {
  cell?: (value: unknown, row: T) => JSX.Element;
  href?: (row: T) => string | UrlLink | undefined;
}

export interface DataGridProps<T extends object>
  extends
    DataGridSpecProps,
    ReferenceProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof DataGridSpecProps | "children"> {
  "aria-label": string;
  source: RowSource<T>;
  columns: readonly DataGridColumnProps<T>[];
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  columnWidths?: Readonly<Record<string, number>>;
  defaultColumnWidths?: Readonly<Record<string, number>>;
  filters?: readonly FilterRule[];
  defaultFilters?: readonly FilterRule[];
  groupBy?: string | null;
  collapsedGroups?: readonly string[];
  defaultCollapsedGroups?: readonly string[];
  staged?: StagedChanges;
  people?: SharedPeople<GridPlace>;
  isOutline?: boolean;
  empty?: JSX.Element;
  toolbar?: JSX.Element;
  exportFormats?: readonly ExportFormat[];
  exportName?: string;
  exportLimit?: number;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onColumnOrderChange?: (order: string[], details: ChangeDetails) => void;
  onColumnWidthsChange?: (widths: Record<string, number>, details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
  onCellsChange?: (changes: readonly CellChange[], details: ChangeDetails) => void;
  onExport?: (request: ExportRequest, details: ChangeDetails) => void;
  class?: string;
}

const toSorts = (sort: DataTableSort | null | undefined) =>
  sort === undefined ? undefined : sort ? [sort] : [];

const isDrawnByCell = <T extends object>({ cell, href }: DataGridColumnProps<T>) =>
  cell !== undefined || href !== undefined;

const isOnHandle = ({ target }: Event) =>
  (target as Element).closest(".culmen-data-grid__resize") !== null;

const linkIn = (element: Element | null | undefined) =>
  element?.querySelector<HTMLAnchorElement>(".culmen-data-grid__link");

const messages = { ...dataGridMessages, ...columnsMessages };

const noContent: readonly unknown[] = [undefined, null, false, true, ""];

const quietKeys = ["Tab", "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Escape"];

const sameItems = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((item, at) => item === b[at]);

const shownValue = <T extends object>(
  column: GridColumn<T>,
  row: GridRow<T>,
  drafts: ReadonlyMap<string, CellDraft> | undefined,
  stagedCells: ReadonlyMap<string, StagedChange> | undefined,
) => {
  const draft = drafts?.get(column.key);
  if (draft) return draft.value;
  const proposed = stagedCells?.get(column.key);
  return proposed ? proposed.after : cellValue(column, row.data);
};

const changeOf =
  (event: Event): ChangeMaker =>
  (reason) =>
    changeFrom(reason, event);

const past = (value: number, from: number, to: number) =>
  value < from ? value - from : Math.max(0, value - to);

interface RowTexts {
  columns: readonly object[];
  texts: readonly (string | null)[];
}

const writeTexts = (line: Element, { columns, texts }: RowTexts, last: RowTexts | undefined) => {
  const drawn = last?.columns === columns ? last.texts : [];
  let cell = line.firstElementChild;
  for (const [at, text] of texts.entries()) {
    if (text !== null && text !== drawn[at]) {
      const node = cell!.firstChild as Text | null;
      if (node) node.data = text;
      else cell!.textContent = text;
    }
    cell = cell!.nextElementSibling;
  }
};

function Editor<T extends object>(props: {
  column: GridColumn<T>;
  editor: GridEditor<T>;
  message: string;
  people: string | undefined;
  onType: (text: string, incomplete: boolean) => void;
}) {
  const type = () => columnType(props.column);
  const text = untrack(() => props.editor.text);
  const common = () => ({
    class: "culmen-data-grid__editor",
    "aria-label": columnTitle(props.column),
    "aria-invalid": props.editor.problem === null ? undefined : ("true" as const),
    "aria-describedby": props.editor.problem === null ? undefined : props.message,
    "aria-description": props.editor.problem === null ? props.people : undefined,
  });
  const read = (event: Event & { currentTarget: HTMLInputElement | HTMLSelectElement }) =>
    props.onType(event.currentTarget.value, event.currentTarget.validity.badInput);
  return (
    <Show
      when={type() === "choice"}
      fallback={
        <input
          {...common()}
          type={type() === "date" ? "date" : "text"}
          inputmode={type() === "number" ? "decimal" : undefined}
          autocomplete="off"
          defaultValue={text}
          onInput={read}
        />
      }
    >
      <select {...common()} onInput={read}>
        <Show when={!columnOptions(props.column).some(({ value }) => value === text)}>
          <option value={text} selected={props.editor.text === text}>
            {text}
          </option>
        </Show>
        <For each={columnOptions(props.column)} keyed={({ value }) => value}>
          {(option) => (
            <option value={option().value} selected={option().value === props.editor.text}>
              {option().label}
            </option>
          )}
        </For>
      </select>
    </Show>
  );
}

export function DataGrid<T extends object>(props: DataGridProps<T>) {
  const { t, locale } = useMessages(messages);
  const rest = omit(
    props,
    "aria-label",
    "source",
    "columns",
    "density",
    "sort",
    "defaultSort",
    "filters",
    "defaultFilters",
    "groupBy",
    "collapsedGroups",
    "defaultCollapsedGroups",
    "staged",
    "people",
    "isOutline",
    "empty",
    "onSortChange",
    "onCollapsedGroupsChange",
    "onCellsChange",
    "columnResize",
    "columnMove",
    "columnOrder",
    "defaultColumnOrder",
    "columnWidths",
    "defaultColumnWidths",
    "onColumnOrderChange",
    "onColumnWidthsChange",
    "toolbar",
    "exportFormats",
    "exportName",
    "exportLimit",
    "onExport",
    "surface",
    "references",
    "onRefer",
    "class",
    "style",
  );
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const id = createUniqueId();
  const given = createMemo<readonly DataGridColumnProps<T>[]>((last) =>
    keepEqual(last, deep(props.columns)),
  );
  const settings = createMemo(() => ({
    source: props.source,
    columns: given(),
    columnOrder: props.columnOrder && deep(props.columnOrder),
    columnWidths: props.columnWidths && deep(props.columnWidths),
    sorts: toSorts(props.sort),
    filters: props.filters && deep(props.filters),
    groupBy: props.groupBy,
    collapsedGroups: props.collapsedGroups,
    staged: props.staged,
  }));
  const grid = untrack(() =>
    createGrid<T, DataGridColumnProps<T>>(settings(), {
      t,
      columnText: t,
      locale,
      defaultColumnOrder: props.defaultColumnOrder,
      defaultColumnWidths: props.defaultColumnWidths,
      onColumnOrderChange: (order, details) => props.onColumnOrderChange?.(order, details),
      onColumnWidthsChange: (widths, details) => props.onColumnWidthsChange?.(widths, details),
      defaultSorts: toSorts(props.defaultSort),
      defaultFilters: props.defaultFilters,
      defaultCollapsedGroups: props.defaultCollapsedGroups,
      onSortChange: ([sort = null], details) => props.onSortChange?.(sort, details),
      onCollapsedGroupsChange: (keys, details) => props.onCollapsedGroupsChange?.(keys, details),
      onCellsChange: (changes, details) => props.onCellsChange?.(changes, details),
    }),
  );
  const [state, setState] = createSignal(grid.state());
  createEffect(settings, (next) => untrack(() => grid.update(next)), { defer: true });

  const columns = createMemo(() => state().columns);
  const bands = createMemo(() => headerBands(columns()));
  const firstRow = () => bands().length + 2;
  const columnDrag = createMemo(() => state().columnDrag);
  const columnWidths = createMemo(() => state().columnWidths);
  const layout = createMemo(() =>
    columnLayout(columns(), shownWidths(columnWidths(), columnDrag())),
  );
  const insets = createMemo(() => (props.columnResize ? insetValues(columns()) : layout().insets));
  const canArrange = () => ({
    move: props.columnMove ?? false,
    resize: props.columnResize ?? false,
  });
  const style = () => {
    const own = {
      "--culmen-data-grid-columns": layout().template,
      "--culmen-data-grid-width": layout().width,
      "--culmen-data-grid-pinned": layout().pinned,
      ...(props.columnResize && insetProperties(columns(), layout())),
    };
    if (typeof props.style !== "string") return { ...(props.style || undefined), ...own };
    const sizes = Object.entries(own).map(([name, size]) => `; ${name}: ${size}`);
    return props.style + sizes.join("");
  };
  const blocks = createMemo(() => state().blocks);
  const drafts = createMemo(() => state().drafts);
  const stagedCells = createMemo(() => state().stagedCells);
  const waiting = createMemo(() => stagedCount(stagedCells()));
  const span = createMemo(() => state().span);
  const shownRows = createMemo(() => state().shownRows);
  const active = createMemo(() => state().active);
  const editor = createMemo(() => state().editor);
  const total = createMemo(() => state().total);
  const lines = createMemo(() => state().lines);
  const collapsed = createMemo(() => new Set(state().collapsedGroups));
  const range = createMemo(() => (state().range ? grid.range() : null));
  const notice = createMemo(() => state().notice);
  const sort = createMemo(() => state().sorts[0]);
  const text = createMemo(() => createCellText(locale()));
  const problem = createMemo(() => {
    const { editor: open, active: at } = state();
    if (!open) return grid.problem();
    return open.problem === null
      ? null
      : { ...at, status: "invalid" as const, message: open.problem };
  });
  const layer = createMemo(() => {
    const at = editor() ?? problem();
    const position = columns().findIndex((entry) => entry.key === at?.key);
    const column = columns()[position];
    return at && column ? { row: at.row, position, column } : null;
  });
  const isDrawn = ({ row }: GridCell) =>
    row === headerRow || (row >= span().start && row < span().start + span().count);
  const referred = createMemo(() => {
    const cells = state().referred;
    return cells && { rows: new Set(cells.rows), columns: cells.columns };
  });
  const canRefer = () => props.onRefer !== undefined && props.surface !== undefined;
  const refersToRow = createMemo(() => lines().rowAt(active().row) !== undefined);
  const [Menu, setMenu] = createSignal<Component<DataGridMenuProps>>();
  const [menuAnchor, setMenuAnchor] = createSignal<HTMLElement | null>(null);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [menuColumn, setMenuColumn] = createSignal<ColumnMenu | null>(null);
  const messageId = `${id}-message`;
  const inset = (column: GridColumn<T>) =>
    column.pin && { [`inset-inline-${column.pin}`]: insets().get(column.key) };

  const [alignEnd, setAlignEnd] = createSignal(false);
  let viewport!: HTMLDivElement;
  let head!: HTMLDivElement;
  let rows!: HTMLDivElement;
  let over: HTMLDivElement | undefined;
  let holdsFocus = false;
  const [isInside, setInside] = createSignal(false);
  let pressedActive = false;
  let hidden = false;

  const isRtl = () => getComputedStyle(viewport).direction === "rtl";

  const cellElement = ({ row, key }: GridCell) => {
    const { columns: all, span: drawn } = grid.state();
    const line = row === headerRow ? head.lastElementChild : rows.children[row - drawn.start];
    return (line?.children[all.findIndex((entry) => entry.key === key)] ??
      line?.firstElementChild ??
      undefined) as HTMLElement | undefined;
  };

  const cellOf = (event: Pick<Event, "target">): GridCell | undefined => {
    const target = event.target as Element;
    const cell = target.closest('[role="gridcell"], [role="columnheader"]');
    if (!cell || cell === over) return undefined;
    const row = Number(cell.parentElement!.ariaRowIndex) - untrack(firstRow);
    if (row < headerRow) return undefined;
    const { active: at, columns: all } = grid.state();
    if (cell.ariaColSpan) return { row, key: at.key };
    const column = all[Number(cell.ariaColIndex) - 1];
    return column && { row, key: column.key };
  };

  const focusActive = () => {
    const { active: at, editor: open } = grid.state();
    const focus = document.activeElement;
    if (over?.contains(focus) && (open || grid.problem())) return;
    const field = open ? over?.querySelector<HTMLElement>("input, select") : undefined;
    const target = field ?? (untrack(() => isDrawn(at)) ? cellElement(at) : undefined) ?? viewport;
    if (target === focus) return;
    target.focus({ preventScroll: true });
    if (field instanceof HTMLInputElement && field.type === "text")
      field.setSelectionRange(field.value.length, field.value.length);
    if (field instanceof HTMLSelectElement) field.getBoundingClientRect();
  };

  const pinnedWidth = (side: "start" | "end") =>
    [...head.lastElementChild!.querySelectorAll<HTMLElement>(`[data-pin="${side}"]`)].reduce(
      (sum, cell) => sum + cell.offsetWidth,
      0,
    );

  const showColumn = (key: string) => {
    const column = grid.state().columns.find((entry) => entry.key === key);
    const box = cellElement({ row: headerRow, key })?.getBoundingClientRect();
    if (!column || !box) return;
    const rtl = isRtl();
    const left = viewport.getBoundingClientRect().left + viewport.clientLeft;
    const low = left + pinnedWidth(rtl ? "end" : "start");
    const high = left + viewport.clientWidth - pinnedWidth(rtl ? "start" : "end");
    const middle = (box.left + box.right) / 2 - left;
    if (key === grid.state().active.key) setAlignEnd(middle > viewport.clientWidth / 2 !== rtl);
    if (column.pin) return;
    if (box.left < low || box.width > high - low) viewport.scrollLeft += box.left - low;
    else if (box.right > high) viewport.scrollLeft += box.right - high;
  };

  const scrollToCell = ({ row, key }: GridCell) => {
    const top = grid.topFor(row);
    if (Math.abs(top - viewport.scrollTop) >= 1) {
      viewport.scrollTop = top;
      grid.measure({ top: viewport.scrollTop });
    }
    showColumn(key);
    flush();
  };

  const showCell = (cell: GridCell) => {
    scrollToCell(cell);
    focusActive();
  };

  const showActive = () => showCell(grid.state().active);

  const act = (run: () => void) => () => {
    run();
    showActive();
  };

  let search: AbortController | undefined;
  onCleanup(() => search?.abort());
  const showNextStaged = async (event: Event) => {
    search?.abort();
    const { signal } = (search = new AbortController());
    try {
      if (await grid.nextStaged(changeFrom("next-change-press", event), signal)) showActive();
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  };

  createReferenceSurface(props, {
    versionOf: grid.versionOf,
    loadVersion: grid.loadVersion,
    reveal: (reference, { focus, signal }) => {
      if (focus) viewport.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (reference.kind === "surface") {
        if (focus) focusActive();
        return undefined;
      }
      return grid.reveal(reference, signal, (cell) => {
        if (focus) {
          if (!grid.activate(cell, createChange("reference-reveal"))) return false;
          showActive();
          return true;
        }
        if (holdsFocus) return Math.abs(grid.topFor(cell.row) - viewport.scrollTop) < 1;
        scrollToCell(cell);
        return true;
      });
    },
  });

  const refer = (kind: "cells" | "rows", event: Event) => {
    const { surface } = props;
    if (surface === undefined || !props.onRefer) return;
    const details = changeFrom("reference-press", event);
    const finish = (reference: Reference | undefined) => {
      if (!reference) return;
      props.onRefer?.(reference, details);
      if (!details.canceled) grid.announceReference(reference);
    };
    const made = grid.refer(surface, kind);
    if (made instanceof Promise) void made.then(finish);
    else finish(made);
  };

  const isInRange = ({ row, key }: GridCell) => {
    const area = grid.range();
    const at = grid.state().columns.findIndex((column) => column.key === key);
    return (
      area !== null && row >= area.top && row <= area.bottom && at >= area.left && at <= area.right
    );
  };

  const openMenu = (anchor: HTMLElement, column: ColumnMenu | null) => {
    setMenuAnchor(anchor);
    setMenuColumn(column);
    setMenuOpen(true);
    if (!Menu())
      void import("./data-grid-menu.tsx").then(
        ({ DataGridMenu }) => setMenu(() => DataGridMenu),
        (error: unknown) => {
          setMenuOpen(false);
          throw error;
        },
      );
  };

  const openColumnMenu = (cell: GridCell | undefined, event: Event) => {
    if (cell?.row !== headerRow) return false;
    const button = cellElement(cell)?.querySelector<HTMLElement>(".culmen-data-grid__menu");
    if (!button) return false;
    event.preventDefault();
    if (grid.activate(cell, changeFrom("cell-edit", event)))
      openMenu(button, grid.columnMenu(cell.key, untrack(canArrange), isRtl()));
    return true;
  };

  const columnMenuHeader = () => {
    const column = menuColumn();
    return column ? cellElement({ row: headerRow, key: column.key }) : undefined;
  };

  const actOnColumn = (action: ColumnAction, event: Event) => {
    const { key } = menuColumn() ?? {};
    const header = columnMenuHeader();
    if (key === undefined || !header) return;
    const details = changeFrom("item-press", event);
    if (action === "move-before") grid.stepColumn(key, -1, details);
    else if (action === "move-after") grid.stepColumn(key, 1, details);
    else if (action === "reset-width") grid.resizeColumn(key, null, details);
    else grid.stepColumnWidth(key, action === "wider" ? 1 : -1, details, measuredWidth(header));
    flush();
    showColumn(key);
  };

  const onContextMenu = (event: MouseEvent) => {
    if (openColumnMenu(cellOf(event), event)) return;
    const cell = canRefer() ? cellOf(event) : undefined;
    if (!cell || grid.state().lines.rowAt(cell.row) === undefined) return;
    if (!isInRange(cell) && !grid.activate(cell, changeFrom("cell-edit", event))) return;
    event.preventDefault();
    openMenu(cellElement(cell) ?? viewport, null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as Element;
    const inProblem = over?.contains(target) && !grid.state().editor;
    if (inProblem && event.key === "Escape") cellElement(grid.state().active)?.focus();
    if (inProblem || (target !== viewport && !over?.contains(target) && !target.ariaColIndex))
      return;
    const isAltOnly = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (canRefer() && isAltOnly && event.key === "Enter" && !grid.state().editor) {
      event.preventDefault();
      if (!event.repeat) refer("cells", event);
      return;
    }
    if (isAltOnly && event.key === "ArrowDown" && !event.repeat && !grid.state().editor)
      if (openColumnMenu(grid.state().active, event)) return;
    const isPlain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const link =
      event.key === "Enter" && isPlain && !grid.state().editor
        ? linkIn(cellElement(grid.state().active))
        : undefined;
    if (link) {
      event.preventDefault();
      if (!event.repeat) link.click();
      return;
    }
    const pressed = grid.press(event, changeOf(event), isRtl());
    if (pressed === "done" || pressed === "held") event.preventDefault();
    if (pressed === "held") return;
    if (pressed === "done") showCell(grid.state().range?.end ?? grid.state().active);
    else if (pressed || (target === viewport && !quietKeys.includes(event.key))) showActive();
  };

  const onFocusIn = (event: FocusEvent) => {
    if (!holdsFocus) grid.arrive();
    holdsFocus = true;
    setInside(true);
    const cell = cellOf(event);
    const isLink = (event.target as Element).matches(".culmen-data-grid__link");
    if (!cell || (grid.activate(cell, changeFrom("cell-edit", event)) && !isLink)) return;
    flush();
    focusActive();
  };

  const onFocusOut = (event: FocusEvent) => {
    if (viewport.contains(event.relatedTarget as Node | null)) return;
    const from = event.target as Node;
    queueMicrotask(() => {
      const stays = !from.isConnected || !document.hasFocus();
      if (stays || viewport.contains(document.activeElement)) return;
      holdsFocus = false;
      setInside(false);
      grid.saveEditor(changeFrom("cell-edit", event));
    });
  };

  const openAt = (event: Event) => {
    const cell = cellOf(event);
    const { active: at } = grid.state();
    if (cell?.row === at.row && cell.key === at.key && grid.open()) showActive();
  };

  const cellAtPoint = (x: number, y: number) => {
    const box = viewport.getBoundingClientRect();
    const rtl = isRtl();
    const low = box.left + viewport.clientLeft;
    const top = head.getBoundingClientRect().bottom;
    const element = document.elementFromPoint(
      Math.max(low + 1, Math.min(x, low + viewport.clientWidth - 1)),
      Math.max(top + 1, Math.min(y, box.top + viewport.clientTop + viewport.clientHeight - 1)),
    );
    const cell = element && viewport.contains(element) ? cellOf({ target: element }) : undefined;
    const left = low + pinnedWidth(rtl ? "end" : "start");
    const right = low + viewport.clientWidth - pinnedWidth(rtl ? "start" : "end");
    return {
      cell,
      along: past(x, left, right),
      down: past(y, top, box.top + viewport.clientTop + viewport.clientHeight),
    };
  };

  let stopDrag: (() => void) | undefined;
  const startDrag = () => {
    let point: { x: number; y: number } | undefined;
    let frame = 0;
    let isPainting = false;
    const paint = () => {
      frame = 0;
      if (!point) return;
      const { cell, along, down } = cellAtPoint(point.x, point.y);
      const { active: at } = grid.state();
      isPainting ||= cell !== undefined && (cell.row !== at.row || cell.key !== at.key);
      if (!isPainting) return;
      if (cell) grid.extendTo(cell);
      const before = [viewport.scrollLeft, viewport.scrollTop];
      viewport.scrollBy(along / 4, down / 4);
      if (before[0] !== viewport.scrollLeft || before[1] !== viewport.scrollTop)
        frame = requestAnimationFrame(paint);
    };
    const move = (event: PointerEvent) => {
      point = { x: event.clientX, y: event.clientY };
      frame ||= requestAnimationFrame(paint);
    };
    const events = new AbortController();
    stopDrag = () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
    const { signal } = events;
    document.addEventListener("pointermove", move, { signal });
    document.addEventListener("pointerup", stopDrag, { signal });
    document.addEventListener("pointercancel", stopDrag, { signal });
  };

  const keepsRange = (event: MouseEvent, cell: GridCell | undefined) =>
    cell !== undefined &&
    canRefer() &&
    (event.button === 2 || (event.button === 0 && event.ctrlKey)) &&
    isInRange(cell);

  const onPointerDown = (event: PointerEvent) => {
    grid.forget();
    const cell = cellOf(event);
    if (cell) grid.arrive();
    if (keepsRange(event, cell)) return;
    const { active: at } = grid.state();
    if (cell?.row === headerRow && event.isPrimary && event.button === 0) {
      stopDrag?.();
      stopDrag = startColumnDrag(grid, event, {
        can: untrack(canArrange),
        viewport,
        headers: () => [...head.lastElementChild!.children] as HTMLElement[],
        rtl: isRtl(),
        change: (cause) => changeFrom("drag", cause),
      });
    }
    pressedActive = holdsFocus && cell?.row === at.row && cell.key === at.key;
    if (!cell || cell.row === headerRow || event.button !== 0 || event.pointerType === "touch")
      return;
    if (!event.shiftKey) grid.collapse();
    stopDrag?.();
    startDrag();
  };

  const onMouseDown = (event: MouseEvent) => {
    if (keepsRange(event, cellOf(event))) {
      event.preventDefault();
      return;
    }
    if (isOnHandle(event)) {
      event.preventDefault();
      return;
    }
    const cell = event.button === 0 && event.shiftKey ? cellOf(event) : undefined;
    if (!cell || !holdsFocus || !grid.extendTo(cell)) return;
    event.preventDefault();
    focusActive();
  };

  const isOnCell = (place: Element) =>
    viewport.contains(place) && !over?.contains(place) && !takesText(place);

  const onCopy = (event: ClipboardEvent) => {
    const isCut = event.type === "cut";
    const cells = grid.cut();
    if (!cells) return;
    const { text: copied } = cells;
    event.preventDefault();
    const clear = () => {
      if (isCut) cells.clear(changeFrom("cell-clear", event));
    };
    if (typeof copied === "string") {
      event.clipboardData?.setData("text/plain", copied);
      clear();
      return;
    }
    const blob = copied.then((found) => {
      if (found === undefined) throw new DOMException("The rows were not read.", "AbortError");
      return new Blob([found], { type: "text/plain" });
    });
    navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]).then(clear, () => {
      grid.copyFailed();
    });
  };

  const onPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    grid.paste(event.clipboardData?.getData("text/plain") ?? "", changeFrom("cell-paste", event));
  };

  const onDoubleClick = (event: MouseEvent) => {
    const cell = isOnHandle(event) ? cellOf(event) : undefined;
    if (cell) grid.resizeColumn(cell.key, null, changeFrom("reset-press", event));
    else openAt(event);
  };

  const onClick = (event: MouseEvent) => {
    if (isOnHandle(event)) return;
    const cell = cellOf(event);
    if ((event.target as Element).closest(".culmen-data-grid__menu")) {
      openColumnMenu(cell, event);
      return;
    }
    const group = cell && (grid.state().lines.groupAt(cell.row) ?? grid.branchAt(cell));
    if (group && !event.shiftKey) {
      grid.toggleGroup(group, changeFrom("group-press", event));
      return;
    }
    if (cell?.row === headerRow) grid.toggleSort(cell.key, changeFrom("sort-press", event));
    else if (pressedActive && (event as PointerEvent).pointerType === "touch") openAt(event);
  };

  const keepScroll = () => {
    if (Math.abs(viewport.scrollTop - grid.top()) >= 1) viewport.scrollTop = grid.top();
  };

  const measure = () => {
    const { clientHeight } = viewport;
    hidden = clientHeight === 0;
    if (hidden) return;
    const rowSize = parseFloat(getComputedStyle(head.lastElementChild!).height);
    const size = clientHeight - rowSize * head.childElementCount;
    grid.measure({ size: Math.max(size, rowSize), rowSize });
    keepScroll();
  };

  onSettled(() => {
    const unsubscribe = grid.subscribe(() => setState(grid.state()));
    measure();
    const disconnect = grid.connect();
    const box = new ResizeObserver(measure);
    box.observe(viewport);
    box.observe(head);
    const scroll = () => {
      if (!hidden) grid.measure({ top: viewport.scrollTop });
    };
    viewport.addEventListener("scroll", scroll, { passive: true });
    const stopClipboard = watchClipboard(isOnCell, { onCopy, onPaste });
    return () => {
      stopClipboard();
      stopDrag?.();
      viewport.removeEventListener("scroll", scroll);
      box.disconnect();
      unsubscribe();
      disconnect();
    };
  });

  const order = createMemo(() => state().order);
  const skipped = createMemo(() => shownRows().skipped);
  createEffect(() => [order(), skipped()], keepScroll, { defer: true });
  createEffect(
    () => [span(), active(), layer(), columns()],
    () => {
      if (holdsFocus) untrack(focusActive);
    },
    { defer: true },
  );

  const [there, setThere] = createSignal(noGridPeople);
  const presence = createMemo(() => props.people && createGridPresence(props.people));
  createEffect(presence, (people) => {
    if (!people) {
      setThere(noGridPeople);
      return;
    }
    const read = () => setThere(people.read());
    const stop = people.subscribe(read);
    read();
    return () => {
      stop();
      people.moveTo(null);
    };
  });
  const activeRow = createMemo(() => rowAt(blocks(), lines().rowAt(active().row) ?? -1)?.id);
  const activePeople = () => {
    const here = peopleInCell(peopleInRow(there(), activeRow()), active().key);
    return here && t("dataGrid.here", { names: here.names });
  };
  createEffect(
    () => ({
      people: presence(),
      at: isInside() ? { line: active().row, column: active().key, row: activeRow() } : null,
    }),
    ({ people, at }) => people?.moveTo(at),
  );

  const hasMenu = (column: GridColumn<T>) => hasColumnMenu(column, canArrange());
  const isDragged = (key: string, kind: ColumnDrag["kind"]) =>
    columnDrag()?.kind === kind && columnDrag()?.key === key;
  const dropAt = (key: string) => {
    const drag = columnDrag();
    return drag?.kind === "move" && drag.over === key ? drag.side : undefined;
  };

  const toolbar = children(() => props.toolbar);
  const hasToolbar = () => !noContent.includes(toolbar());
  const canExport = () => (props.exportFormats?.length ?? 0) > 0;
  const selectedRows = createMemo(() =>
    canExport() && columns() && lines() && range() ? grid.selectedRows() : null,
  );

  const formatCount = (count: number) => new Intl.NumberFormat(locale()).format(count);

  const Line = (line: { index: number }) => {
    const row = createMemo(() => rowAt(blocks(), lines().rowAt(line.index) ?? -1));
    const outline = createMemo(() => row()?.outline);
    const isOpen = createMemo(() => outline()?.isOpen);
    const rowDrafts = createMemo(() => {
      const found = row();
      return found && drafts().get(found.id);
    });
    const rowStaged = createMemo(() => {
      const found = row();
      return found && stagedCells().get(found.id);
    });
    const others = createMemo(() => peopleInRow(there(), row()?.id));
    const activeKey = createMemo(() => (active().row === line.index ? active().key : undefined));
    const selected = createMemo(() => {
      const area = range();
      return area && line.index >= area.top && line.index <= area.bottom ? area : null;
    });
    const isSelected = (at: number) => {
      const area = selected();
      return area !== null && at >= area.left && at <= area.right;
    };
    const isReferred = createMemo(() => {
      const found = referred() && row();
      return found !== null && found !== undefined && referred()!.rows.has(found.id);
    });
    const locked = createMemo(
      () => {
        const found = row();
        return columns().filter((column) => found && !grid.isEditable(column, found.data));
      },
      { equals: sameItems },
    );
    const texts = createMemo(() => {
      const found = row();
      const all = columns();
      const shown = all.map((column) =>
        isDrawnByCell(column)
          ? null
          : found
            ? text()(column, shownValue(column, found, rowDrafts(), rowStaged()), found.data)
            : "",
      );
      return { columns: all, texts: shown };
    });
    let element!: HTMLDivElement;
    createEffect(texts, (next, last) => writeTexts(element, next, last));
    return (
      <div
        ref={element}
        class="culmen-data-grid__row"
        role="row"
        aria-rowindex={line.index + firstRow()}
        aria-level={outline()?.level}
        aria-expanded={isOpen() === undefined ? undefined : isOpen() ? "true" : "false"}
        data-total={outline()?.isTotal ? "" : undefined}
        data-loading={row() ? undefined : ""}
        style={
          outline()?.level === undefined
            ? undefined
            : { "--culmen-data-grid-level": String(outline()!.level) }
        }
      >
        <For each={columns()}>
          {(column, at) => {
            const here = () => peopleInCell(others(), column.key);
            const status = () => cellStatus(rowDrafts(), column.key, rowStaged()?.get(column.key));
            const content = () => {
              const found = row();
              if (!found) return undefined;
              const value = shownValue(column, found, rowDrafts(), rowStaged());
              const drawn = column.cell
                ? column.cell(value, found.data)
                : text()(column, value, found.data);
              const target = column.href?.(found.data);
              const link = typeof target === "string" ? { href: target } : target;
              return link && isSafeUrl(link.href) ? (
                <a {...link} class="culmen-data-grid__link" tabindex="-1" draggable="false">
                  {drawn}
                </a>
              ) : (
                drawn
              );
            };
            return (
              <div
                class="culmen-data-grid__cell"
                role="gridcell"
                aria-colindex={at() + 1}
                aria-readonly={locked().includes(column) ? "true" : undefined}
                aria-invalid={
                  status() === "rejected" || status() === "conflict" ? "true" : undefined
                }
                aria-describedby={activeKey() === column.key && problem() ? messageId : undefined}
                tabindex={activeKey() === column.key ? "0" : "-1"}
                data-align={columnAlign(column)}
                aria-description={here() && t("dataGrid.here", { names: here()!.names })}
                data-people={here()?.names}
                data-pin={column.pin}
                data-status={status()}
                data-referred={
                  isReferred() && (referred()?.columns?.includes(column.key) ?? true)
                    ? ""
                    : undefined
                }
                aria-selected={isSelected(at()) ? "true" : undefined}
                style={{
                  ...inset(column),
                  ...(here() && { "--culmen-data-grid-person": here()!.hue }),
                }}
              >
                {isDrawnByCell(column) && content()}
              </div>
            );
          }}
        </For>
      </div>
    );
  };

  return (
    <div
      {...rest}
      class={["culmen-data-grid", props.class]}
      data-density={props.density ?? "comfortable"}
      style={style()}
    >
      <Show when={hasToolbar() || canExport()}>
        <div class="culmen-data-grid__toolbar">
          <Show when={hasToolbar()}>
            <div class="culmen-data-grid__tools">{toolbar()}</div>
          </Show>
          <Show when={canExport()}>
            <ExportControl
              block="culmen-data-grid"
              formats={props.exportFormats ?? []}
              selected={selectedRows()}
              limit={props.exportLimit}
              request={(format, which) =>
                grid.exportRequest(format, which, props.exportName ?? props["aria-label"])
              }
              table={grid.exportTable}
              onExport={(request, details) => props.onExport?.(request, details)}
              say={grid.announce}
            />
          </Show>
        </div>
      </Show>
      <div
        ref={viewport}
        class="culmen-data-grid__viewport"
        role={props.isOutline ? "treegrid" : "grid"}
        aria-label={props["aria-label"]}
        aria-rowcount={total() === null ? -1 : lines().count + firstRow() - 1}
        aria-colcount={columns().length}
        aria-multiselectable="true"
        aria-busy={state().loading ? "true" : undefined}
        tabindex={isDrawn(active()) ? "-1" : "0"}
        onKeyDown={onKeyDown}
        onFocusIn={onFocusIn}
        onFocusOut={onFocusOut}
        onPointerDown={onPointerDown}
        onMouseDown={onMouseDown}
        onClick={onClick}
        onDblClick={onDoubleClick}
        onContextMenu={onContextMenu}
      >
        <div ref={head} class="culmen-data-grid__head" role="rowgroup">
          <For each={bands()} keyed={false}>
            {(line, at) => (
              <div
                class="culmen-data-grid__row culmen-data-grid__bands"
                role="row"
                aria-rowindex={at + 1}
              >
                <For each={line()} keyed={false}>
                  {(band) => (
                    <div
                      class="culmen-data-grid__band"
                      role={band().label ? "columnheader" : "presentation"}
                      aria-colindex={band().label ? band().start : undefined}
                      aria-colspan={band().label ? band().count : undefined}
                      data-pin={band().pin}
                      style={{
                        "grid-column": `${band().start} / span ${band().count}`,
                        ...(band().pin && inset(columns()[band().start - 1]!)),
                      }}
                    >
                      <span class="culmen-data-grid__band-label">{band().label}</span>
                    </div>
                  )}
                </For>
              </div>
            )}
          </For>
          <div class="culmen-data-grid__row" role="row" aria-rowindex={firstRow() - 1}>
            <For each={columns()}>
              {(column, at) => (
                <div
                  class="culmen-data-grid__header"
                  role="columnheader"
                  aria-colindex={at() + 1}
                  aria-sort={
                    column.sortable
                      ? sort()?.key === column.key
                        ? sort()!.direction
                        : "none"
                      : undefined
                  }
                  tabindex={active().row === headerRow && active().key === column.key ? "0" : "-1"}
                  aria-label={hasMenu(column) ? column.header : undefined}
                  aria-haspopup={hasMenu(column) ? "menu" : undefined}
                  data-align={columnAlign(column)}
                  data-pin={column.pin}
                  data-moving={isDragged(column.key, "move") ? "" : undefined}
                  data-resizing={isDragged(column.key, "resize") ? "" : undefined}
                  data-drop={dropAt(column.key)}
                  style={inset(column)}
                >
                  <span class="culmen-data-grid__label">{column.header}</span>
                  <Show when={hasMenu(column)}>
                    <button
                      class="culmen-data-grid__menu"
                      type="button"
                      tabindex="-1"
                      aria-label={t("columns.options")}
                      aria-expanded={
                        menuOpen() && menuColumn()?.key === column.key ? "true" : undefined
                      }
                    />
                  </Show>
                  <Show when={props.columnResize && column.resizable !== false}>
                    <div class="culmen-data-grid__resize" aria-hidden="true" />
                  </Show>
                </div>
              )}
            </For>
          </div>
        </div>
        <div
          class="culmen-data-grid__body"
          role="rowgroup"
          style={{ "--culmen-data-grid-rows": String(shownRows().count) }}
        >
          <div
            ref={rows}
            class="culmen-data-grid__rows"
            role="presentation"
            style={{
              translate: `0 calc(${span().start - shownRows().skipped} * var(--culmen-data-grid-row-size))`,
            }}
          >
            <Repeat count={span().count}>
              {(slot) => {
                const index = createMemo(() => span().start + slot);
                const group = createMemo(() => lines().groupAt(index()));
                return (
                  <Show when={group()} fallback={<Line index={index()} />}>
                    {(found) => (
                      <div
                        class="culmen-data-grid__row culmen-data-grid__group"
                        role="row"
                        aria-rowindex={index() + firstRow()}
                      >
                        <div
                          class="culmen-data-grid__group-label"
                          role="gridcell"
                          aria-colindex="1"
                          aria-colspan={columns().length}
                          aria-expanded={collapsed().has(found().key) ? "false" : "true"}
                          tabindex={active().row === index() ? "0" : "-1"}
                        >
                          {grid.groupLabel(found())}
                          <Show when={found().count !== null}>
                            <span class="culmen-data-grid__group-count">
                              {formatCount(found().count!)}
                            </span>
                          </Show>
                        </div>
                      </div>
                    )}
                  </Show>
                );
              }}
            </Repeat>
          </div>
          <Show when={layer()}>
            {(at) => (
              <div
                class="culmen-data-grid__layer"
                role="row"
                aria-rowindex={at().row + firstRow()}
                style={{
                  translate: `0 calc(${at().row - shownRows().skipped} * var(--culmen-data-grid-row-size))`,
                }}
              >
                <div
                  ref={over}
                  class="culmen-data-grid__over"
                  role="gridcell"
                  aria-colindex={at().position + 1}
                  data-pin={at().column.pin}
                  data-side={at().row > span().start + span().count / 2 ? "top" : "bottom"}
                  data-align={alignEnd() ? "end" : "start"}
                  style={{ "grid-column": at().position + 1, ...inset(at().column) }}
                >
                  <Show when={editor()}>
                    {(open) => (
                      <Editor
                        column={at().column}
                        editor={open()}
                        message={messageId}
                        people={activePeople()}
                        onType={grid.type}
                      />
                    )}
                  </Show>
                  <Show when={problem()}>
                    {(found) => (
                      <div class="culmen-data-grid__problem" data-status={found().status}>
                        <span id={messageId} class="culmen-data-grid__message">
                          {[found().message, activePeople()].filter(Boolean).join(" ")}
                        </span>
                        <Show when={found().status !== "invalid"}>
                          <span class="culmen-data-grid__choices">
                            <Show when={found().status === "conflict"}>
                              <Button size="sm" variant="outline" onClick={act(grid.keepMine)}>
                                {t("dataGrid.keepMine")}
                              </Button>
                            </Show>
                            <Show when={found().status === "unsaved"}>
                              <Button size="sm" variant="outline" onClick={act(grid.tryAgain)}>
                                {t("dataGrid.tryAgain")}
                              </Button>
                            </Show>
                            <Show
                              when={found().status === "staged"}
                              fallback={
                                <Button size="sm" variant="outline" onClick={act(grid.discard)}>
                                  {found().status === "conflict"
                                    ? t("dataGrid.takeTheirs")
                                    : t("dataGrid.discard")}
                                </Button>
                              }
                            >
                              <Button size="sm" variant="outline" onClick={act(grid.keepChange)}>
                                {t("dataGrid.keep")}
                              </Button>
                              <Button size="sm" variant="outline" onClick={act(grid.undoChange)}>
                                {t("dataGrid.undo")}
                              </Button>
                            </Show>
                          </span>
                        </Show>
                      </div>
                    )}
                  </Show>
                </div>
              </div>
            )}
          </Show>
        </div>
      </div>
      <Show when={canRefer()}>
        <div class="culmen-data-grid__refer">
          <Button
            size="sm"
            variant="outline"
            disabled={!refersToRow()}
            onClick={(event) => refer("cells", event)}
          >
            {t(range() ? "dataGrid.referCells" : "dataGrid.refer")}
          </Button>
        </div>
      </Show>
      <Show when={total() === 0 && lines().count === 0 && !state().loading}>
        <div class="culmen-data-grid__empty">{props.empty ?? t("dataGrid.empty")}</div>
      </Show>
      <Show when={waiting() > 0}>
        <div class="culmen-data-grid__staged">
          <span>{t("dataGrid.stagedCount", { count: waiting() })}</span>
          <span class="culmen-data-grid__choices">
            <Button
              size="sm"
              variant="ghost"
              onClick={(event: MouseEvent) => void showNextStaged(event)}
            >
              {t("dataGrid.showNext")}
            </Button>
            <Button size="sm" variant="outline" onClick={act(grid.keepChanges)}>
              {t("dataGrid.keepAll")}
            </Button>
            <Button size="sm" variant="outline" onClick={act(grid.undoChanges)}>
              {t("dataGrid.undoAll")}
            </Button>
          </span>
        </div>
      </Show>
      <Show when={notice()}>
        {(found) => <div class="culmen-data-grid__notice">{found()}</div>}
      </Show>
      <Show when={state().failure}>
        <div class="culmen-data-grid__failure">
          <span>{t("dataGrid.loadFailed")}</span>
          <Button size="sm" variant="outline" onClick={() => grid.reload()}>
            {t("dataGrid.tryAgain")}
          </Button>
        </div>
      </Show>
      <div class="culmen-data-grid__status" aria-live="polite" ref={speaker}>
        {state().announcement}
      </div>
      <Show when={menuAnchor() && Menu()}>
        <Dynamic
          component={Menu()!}
          anchor={menuAnchor()!}
          open={menuOpen()}
          isRange={range() !== null}
          isManyRows={range() !== null && range()!.top !== range()!.bottom}
          column={menuColumn()}
          finalFocus={columnMenuHeader}
          onRefer={refer}
          onColumnAction={actOnColumn}
          onClose={() => setMenuOpen(false)}
        />
      </Show>
    </div>
  );
}
