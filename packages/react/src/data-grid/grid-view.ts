import {
  createChange,
  takesText,
  type ChangeDetails,
  type Reference,
  type ReferenceProps,
  type ReferenceSurface,
} from "@culmen/core";
import { changeFrom, watchClipboard } from "@culmen/core/controls";
import {
  measuredWidth,
  type ColumnAction,
  type ColumnTranslate,
} from "@culmen/core/engines/columns";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createGrid,
  headerRow,
  headerRows,
  startColumnDrag,
  type ChangeMaker,
  type ColumnMenu,
  type GridCell,
  type GridGroup,
  type GridSettings,
  type GridState,
  type GridTranslate,
} from "@culmen/core/engines/grid";
import { flushSync } from "react-dom";
import type { DataGridColumnProps, DataGridProps } from "./types.ts";

export interface GridElements {
  viewport: HTMLElement;
  head: HTMLElement;
  rows: HTMLElement;
}

export interface GridScreen {
  setInside: (isInside: boolean) => void;
  setAlignEnd: (alignEnd: boolean) => void;
  openMenu: (anchor: HTMLElement, column: ColumnMenu | null) => void;
}

export interface GridInput<T extends object> extends Pick<
  DataGridProps<T>,
  | "columnResize"
  | "columnMove"
  | "onSortChange"
  | "onColumnOrderChange"
  | "onColumnWidthsChange"
  | "onCollapsedGroupsChange"
  | "onCellsChange"
> {
  t: GridTranslate & ColumnTranslate;
  locale: string | undefined;
  surface: ReferenceProps["surface"];
  onRefer: ReferenceProps["onRefer"];
}

type Settings<T extends object> = GridSettings<T, DataGridColumnProps<T>>;

const quietKeys = ["Tab", "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Escape"];

export const toSorts = (sort: DataTableSort | null | undefined) =>
  sort === undefined ? undefined : sort ? [sort] : [];

const isOnHandle = ({ target }: Event) =>
  (target as Element).closest(".culmen-data-grid__resize") !== null;

const linkIn = (element: Element | null | undefined) =>
  element?.querySelector<HTMLAnchorElement>(".culmen-data-grid__link");

const changeOf =
  (event: Event): ChangeMaker =>
  (reason) =>
    changeFrom(reason, event);

const past = (value: number, from: number, to: number) =>
  value < from ? value - from : Math.max(0, value - to);

const isPlainKey = (event: KeyboardEvent) =>
  !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

export function createGridView<T extends object>(
  settings: Settings<T>,
  input: GridInput<T>,
  defaults: Pick<
    DataGridProps<T>,
    | "defaultSort"
    | "defaultFilters"
    | "defaultCollapsedGroups"
    | "defaultColumnOrder"
    | "defaultColumnWidths"
  >,
  screen: GridScreen,
) {
  let latest = input;
  let followed = settings;
  let shownLocale = input.locale;
  const grid = createGrid<T, DataGridColumnProps<T>>(settings, {
    t: (key, ...values) => latest.t(key, ...values),
    columnText: (key, ...values) => latest.t(key, ...values),
    locale: () => latest.locale,
    defaultColumnOrder: defaults.defaultColumnOrder,
    defaultColumnWidths: defaults.defaultColumnWidths,
    onColumnOrderChange: (order, details) => latest.onColumnOrderChange?.(order, details),
    onColumnWidthsChange: (widths, details) => latest.onColumnWidthsChange?.(widths, details),
    defaultSorts: toSorts(defaults.defaultSort),
    defaultFilters: defaults.defaultFilters,
    defaultCollapsedGroups: defaults.defaultCollapsedGroups,
    onSortChange: ([sort = null], details) => latest.onSortChange?.(sort, details),
    onCollapsedGroupsChange: (keys, details) => latest.onCollapsedGroupsChange?.(keys, details),
    onCellsChange: (changes, details) => latest.onCellsChange?.(changes, details),
  });

  let viewport!: HTMLElement;
  let head!: HTMLElement;
  let rows!: HTMLElement;
  let holdsFocus = false;
  let pressedActive = false;
  let isHidden = false;
  let isDrawing = false;
  let {
    order: shownOrder,
    shownRows: { skipped: shownSkipped },
  } = grid.state();
  let search: AbortController | undefined;
  let stopDrag: (() => void) | undefined;

  const look = () => {
    const state = grid.state();
    return {
      state,
      range: state.range && grid.range(),
      cellProblem: grid.problem(),
      labelOf: (group: GridGroup) => grid.groupLabel(group),
    };
  };
  let seen = look();

  const over = () => rows.nextElementSibling?.firstElementChild ?? undefined;
  const canRefer = () => latest.onRefer !== undefined && latest.surface !== undefined;
  const isRtl = () => getComputedStyle(viewport).direction === "rtl";

  const cellElement = ({ row, key }: GridCell) => {
    const { columns, span } = grid.state();
    const line = row === headerRow ? head.lastElementChild : rows.children[row - span.start];
    return (line?.children[columns.findIndex((entry) => entry.key === key)] ??
      line?.firstElementChild ??
      undefined) as HTMLElement | undefined;
  };

  const cellOf = (event: Pick<Event, "target">): GridCell | undefined => {
    const cell = (event.target as Element).closest('[role="gridcell"], [role="columnheader"]');
    if (!cell || cell === over()) return undefined;
    const { active, columns } = grid.state();
    const row = Number(cell.parentElement!.ariaRowIndex) - headerRows(columns) - 1;
    if (row < headerRow) return undefined;
    if (cell.ariaColSpan) return { row, key: active.key };
    const column = columns[Number(cell.ariaColIndex) - 1];
    return column && { row, key: column.key };
  };

  const isActive = (cell: GridCell | undefined) => {
    const { active } = grid.state();
    return cell?.row === active.row && cell.key === active.key;
  };

  const isDrawn = ({ row }: GridCell) => {
    const { span } = grid.state();
    return row === headerRow || (row >= span.start && row < span.start + span.count);
  };

  const focusActive = () => {
    const { active, editor } = grid.state();
    const focus = document.activeElement;
    const layer = over();
    if (layer?.contains(focus) && (editor || grid.problem())) return;
    const field = editor ? layer?.querySelector<HTMLElement>("input, select") : undefined;
    const target = field ?? (isDrawn(active) ? cellElement(active) : undefined) ?? viewport;
    if (target === focus) return;
    target.focus({ preventScroll: true });
    if (field instanceof HTMLInputElement && field.type === "text")
      field.setSelectionRange(field.value.length, field.value.length);
    if (field instanceof HTMLSelectElement) field.getBoundingClientRect();
  };

  const draw = () => {
    if (!isDrawing) flushSync(() => {});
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
    if (key === grid.state().active.key)
      screen.setAlignEnd(middle > viewport.clientWidth / 2 !== rtl);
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
    draw();
  };

  const showCell = (cell: GridCell) => {
    scrollToCell(cell);
    focusActive();
  };

  const showActive = () => showCell(grid.state().active);

  const showNextStaged = async (event: Event) => {
    search?.abort();
    const { signal } = (search = new AbortController());
    try {
      if (await grid.nextStaged(changeFrom("next-change-press", event), signal)) showActive();
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  };

  const reference: ReferenceSurface = {
    versionOf: grid.versionOf,
    loadVersion: grid.loadVersion,
    reveal: (target, { focus, signal }) => {
      if (focus) viewport.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (target.kind === "surface") {
        if (focus) focusActive();
        return undefined;
      }
      return grid.reveal(target, signal, (cell) => {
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
  };

  const refer = (kind: "cells" | "rows", event: Event) => {
    const { surface } = latest;
    if (surface === undefined || !latest.onRefer) return;
    const details: ChangeDetails<"reference-press"> = changeFrom("reference-press", event);
    const finish = (made: Reference | undefined) => {
      if (!made) return;
      latest.onRefer?.(made, details);
      if (!details.canceled) grid.announceReference(made);
    };
    const made = grid.refer(surface, kind);
    if (made instanceof Promise) void made.then(finish);
    else finish(made);
  };

  const canArrange = () => ({
    move: latest.columnMove ?? false,
    resize: latest.columnResize ?? false,
  });

  const openColumnMenu = (cell: GridCell | undefined, event: Event) => {
    if (cell?.row !== headerRow) return false;
    const button = cellElement(cell)?.querySelector<HTMLElement>(".culmen-data-grid__menu");
    if (!button) return false;
    event.preventDefault();
    if (grid.activate(cell, changeFrom("cell-edit", event)))
      screen.openMenu(button, grid.columnMenu(cell.key, canArrange(), isRtl()));
    return true;
  };

  const headerOf = (column: ColumnMenu | null) =>
    (column && cellElement({ row: headerRow, key: column.key })) ?? null;

  const actOnColumn = (column: ColumnMenu | null, action: ColumnAction, event: Event) => {
    const header = headerOf(column);
    if (!column || !header) return;
    const { key } = column;
    const details = changeFrom("item-press", event);
    if (action === "move-before") grid.stepColumn(key, -1, details);
    else if (action === "move-after") grid.stepColumn(key, 1, details);
    else if (action === "reset-width") grid.resizeColumn(key, null, details);
    else grid.stepColumnWidth(key, action === "wider" ? 1 : -1, details, measuredWidth(header));
    draw();
    showColumn(key);
  };

  const isInRange = ({ row, key }: GridCell) => {
    const area = grid.range();
    const at = grid.state().columns.findIndex((column) => column.key === key);
    return (
      area !== null && row >= area.top && row <= area.bottom && at >= area.left && at <= area.right
    );
  };

  const keepsRange = (event: MouseEvent, cell: GridCell | undefined) =>
    cell !== undefined &&
    canRefer() &&
    (event.button === 2 || (event.button === 0 && event.ctrlKey)) &&
    isInRange(cell);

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

  const startDrag = () => {
    let point: { x: number; y: number } | undefined;
    let frame = 0;
    let isPainting = false;
    const paint = () => {
      frame = 0;
      if (!point) return;
      const { cell, along, down } = cellAtPoint(point.x, point.y);
      isPainting ||= cell !== undefined && !isActive(cell);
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

  const openAt = (event: Event) => {
    if (isActive(cellOf(event)) && grid.open()) showActive();
  };

  const isOnCell = (place: Element) =>
    viewport.contains(place) && !over()?.contains(place) && !takesText(place);

  const inGrid =
    <E extends Event>(handle: (event: E) => void) =>
    (event: E) => {
      if (viewport.contains(event.target as Node)) handle(event);
    };

  const keepsFocus = () => {
    const focus = document.activeElement;
    const { active, editor } = grid.state();
    if (!focus || focus === document.body || editor) return false;
    return !viewport.contains(focus) || (isDrawn(active) && cellElement(active)?.contains(focus));
  };

  const keepScroll = () => {
    if (Math.abs(viewport.scrollTop - grid.top()) >= 1) viewport.scrollTop = grid.top();
  };

  const measure = () => {
    const { clientHeight } = viewport;
    isHidden = clientHeight === 0;
    if (isHidden) return;
    const rowSize = parseFloat(getComputedStyle(head.lastElementChild!).height);
    const size = clientHeight - rowSize * head.childElementCount;
    grid.measure({ size: Math.max(size, rowSize), rowSize });
    keepScroll();
  };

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
    navigator.clipboard
      .write([new ClipboardItem({ "text/plain": blob })])
      .then(clear, () => grid.copyFailed());
  };

  const onPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    grid.paste(event.clipboardData?.getData("text/plain") ?? "", changeFrom("cell-paste", event));
  };

  return {
    grid,
    read: () => {
      if (seen.state !== grid.state()) seen = look();
      return seen;
    },
    reference,
    refer,
    headerOf,
    actOnColumn,
    showNextStaged,
    act: (run: () => void) => {
      run();
      showActive();
    },
    follow: (next: Settings<T>, given: GridInput<T>) => {
      latest = given;
      if (next === followed && given.locale === shownLocale) return;
      followed = next;
      shownLocale = given.locale;
      grid.update(next);
    },
    connect: (elements: GridElements) => {
      ({ viewport, head, rows } = elements);
      measure();
      const disconnect = grid.connect();
      const box = new ResizeObserver(measure);
      box.observe(viewport);
      box.observe(head);
      const scroll = () => {
        if (!isHidden) grid.measure({ top: viewport.scrollTop });
      };
      viewport.addEventListener("scroll", scroll, { passive: true });
      const stopClipboard = watchClipboard(isOnCell, { onCopy, onPaste });
      return () => {
        stopClipboard();
        search?.abort();
        stopDrag?.();
        viewport.removeEventListener("scroll", scroll);
        box.disconnect();
        disconnect();
      };
    },
    settle: ({ order, shownRows: { skipped } }: Pick<GridState<T>, "order" | "shownRows">) => {
      if (order !== shownOrder || skipped !== shownSkipped) {
        shownOrder = order;
        shownSkipped = skipped;
        keepScroll();
      }
      if (!holdsFocus || keepsFocus()) return;
      isDrawing = true;
      focusActive();
      isDrawing = false;
    },
    onKeyDown: inGrid((event: KeyboardEvent) => {
      const target = event.target as Element;
      const layer = over();
      const inProblem = layer?.contains(target) && !grid.state().editor;
      if (inProblem && event.key === "Escape") cellElement(grid.state().active)?.focus();
      if (inProblem || (target !== viewport && !layer?.contains(target) && !target.ariaColIndex))
        return;
      const isAltOnly = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
      if (canRefer() && isAltOnly && event.key === "Enter" && !grid.state().editor) {
        event.preventDefault();
        if (!event.repeat) refer("cells", event);
        return;
      }
      if (isAltOnly && event.key === "ArrowDown" && !event.repeat && !grid.state().editor)
        if (openColumnMenu(grid.state().active, event)) return;
      const link =
        event.key === "Enter" && isPlainKey(event) && !grid.state().editor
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
    }),
    onFocus: inGrid((event: FocusEvent) => {
      if (!holdsFocus) grid.arrive();
      holdsFocus = true;
      screen.setInside(true);
      const cell = cellOf(event);
      const isLink = (event.target as Element).matches(".culmen-data-grid__link");
      if (!cell || (grid.activate(cell, changeFrom("cell-edit", event)) && !isLink)) return;
      draw();
      focusActive();
    }),
    onBlur: inGrid((event: FocusEvent) => {
      if (viewport.contains(event.relatedTarget as Node | null)) return;
      const from = event.target as Node;
      queueMicrotask(() => {
        const stays = !from.isConnected || !document.hasFocus();
        if (stays || viewport.contains(document.activeElement)) return;
        holdsFocus = false;
        screen.setInside(false);
        grid.saveEditor(changeFrom("cell-edit", event));
      });
    }),
    onPointerDown: inGrid((event: PointerEvent) => {
      grid.forget();
      const cell = cellOf(event);
      if (cell) grid.arrive();
      if (keepsRange(event, cell)) return;
      if (cell?.row === headerRow && event.isPrimary && event.button === 0) {
        stopDrag?.();
        stopDrag = startColumnDrag(grid, event, {
          can: canArrange(),
          viewport,
          headers: () => [...head.lastElementChild!.children] as HTMLElement[],
          rtl: isRtl(),
          change: (cause) => changeFrom("drag", cause),
        });
      }
      pressedActive = holdsFocus && isActive(cell);
      if (!cell || cell.row === headerRow || event.button !== 0 || event.pointerType === "touch")
        return;
      if (!event.shiftKey) grid.collapse();
      stopDrag?.();
      startDrag();
    }),
    onMouseDown: inGrid((event: MouseEvent) => {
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
    }),
    onClick: inGrid((event: MouseEvent) => {
      if (isOnHandle(event)) return;
      const cell = cellOf(event);
      if ((event.target as Element).closest(".culmen-data-grid__menu")) {
        openColumnMenu(cell, event);
        return;
      }
      const group = cell && (grid.state().lines.groupAt(cell.row) ?? grid.branchAt(cell));
      if (group && !event.shiftKey) grid.toggleGroup(group, changeFrom("group-press", event));
      else if (cell?.row === headerRow) grid.toggleSort(cell.key, changeFrom("sort-press", event));
      else if (pressedActive && (event as PointerEvent).pointerType === "touch") openAt(event);
    }),
    onDoubleClick: inGrid((event: MouseEvent) => {
      const cell = isOnHandle(event) ? cellOf(event) : undefined;
      if (cell) grid.resizeColumn(cell.key, null, changeFrom("reset-press", event));
      else openAt(event);
    }),
    onContextMenu: inGrid((event: MouseEvent) => {
      if (openColumnMenu(cellOf(event), event)) return;
      const cell = canRefer() ? cellOf(event) : undefined;
      if (!cell || grid.state().lines.rowAt(cell.row) === undefined) return;
      if (!isInRange(cell) && !grid.activate(cell, changeFrom("cell-edit", event))) return;
      event.preventDefault();
      screen.openMenu(cellElement(cell) ?? viewport, null);
    }),
  };
}

export type GridView<T extends object> = ReturnType<typeof createGridView<T>>;
