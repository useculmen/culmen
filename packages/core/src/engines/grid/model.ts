import { createChange, type ChangeDetails } from "../../change.ts";
import type { DataTableSort } from "../../data-table.ts";
import type { GridFilter } from "../../filter.ts";
import {
  createRowLoader,
  indexOfRow,
  rowAt,
  type GridBlocks,
  type GridOrder,
  type RowLoader,
  type RowSpan,
} from "./blocks.ts";
import {
  arrangeColumns,
  cellValue,
  columnType,
  createCellText,
  editText,
  readCell,
  sortText,
  type GridTranslate,
} from "./columns.ts";
import {
  draftAt,
  dropDrafts,
  editCells,
  finishSaving,
  keepDrafts,
  noDrafts,
  startSaving,
  stopSaving,
  type CellChange,
  type CellDraft,
  type CellRef,
  type GridDrafts,
} from "./drafts.ts";
import { headerRow, moveInGrid } from "./move.ts";
import { isSame } from "./same.ts";
import type { CellEdit, EditResult, GridRow, RowSource } from "./source.ts";
import type { GridColumn } from "./view.ts";

const overscan = 4;

const step = 4;

export interface GridCell {
  row: number;
  key: string;
}

export interface GridEditor<T> extends GridCell {
  record: GridRow<T>;
  opened: { text: string; value: unknown };
  text: string;
  incomplete: boolean;
  problem: string | null;
}

export type CellStatus = "saving" | "unsaved" | "rejected" | "conflict";

export interface CellProblem extends GridCell {
  status: Exclude<CellStatus, "saving">;
  message: string;
}

export interface GridState<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  columns: readonly C[];
  sorts: readonly DataTableSort[];
  filters: readonly GridFilter[];
  order: GridOrder;
  blocks: GridBlocks<T>;
  total: number | null;
  loading: boolean;
  failure: { cause: unknown } | null;
  span: RowSpan;
  drafts: GridDrafts;
  active: GridCell;
  editor: GridEditor<T> | null;
  announcement: string;
}

export interface GridSettings<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  source: RowSource<T>;
  columns: readonly C[];
  sorts?: readonly DataTableSort[] | undefined;
  filters?: readonly GridFilter[] | undefined;
}

export interface GridOptions {
  t: GridTranslate;
  locale: () => string | undefined;
  defaultSorts?: readonly DataTableSort[] | undefined;
  defaultFilters?: readonly GridFilter[] | undefined;
  onSortChange?: (sorts: readonly DataTableSort[], details: ChangeDetails) => void;
  onCellsChange?: (changes: readonly CellChange[], details: ChangeDetails) => void;
}

export type GridKey = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "isComposing" | "getModifierState"
>;

export type ChangeMaker = (reason: "sort-press" | "cell-edit" | "cell-clear") => ChangeDetails;

const sameSorts = (a: readonly DataTableSort[], b: readonly DataTableSort[]) =>
  a.length === b.length &&
  a.every(({ key, direction }, at) => key === b[at]!.key && direction === b[at]!.direction);

const nextDirection = { ascending: "descending", descending: undefined } as const;

const replaces = (key: GridKey) =>
  key.key.length === 1 &&
  !key.metaKey &&
  ((!key.ctrlKey && !key.altKey) || key.getModifierState("AltGraph"));

export const cellStatus = (
  row: ReadonlyMap<string, CellDraft> | undefined,
  key: string,
): CellStatus | undefined => {
  const status = row?.get(key)?.status;
  return status === "unsaved" && [...row!.values()].some((draft) => draft.status === "saving")
    ? "saving"
    : status;
};

export function createGrid<T extends object, C extends GridColumn<T> = GridColumn<T>>(
  settings: GridSettings<T, C>,
  options: GridOptions,
) {
  const { t } = options;
  const listeners = new Set<() => void>();
  interface Book {
    source: RowSource<T>;
    rows: RowLoader<T>;
    drafts: GridDrafts;
  }
  let controlled: Pick<GridSettings<T, C>, "sorts" | "filters"> = settings;
  let disconnect: (() => void) | undefined;
  let connected = false;
  let place = { top: 0, size: 0, rowSize: 0 };

  const columns = arrangeColumns(settings.columns);
  const initial = {
    sorts: settings.sorts ?? options.defaultSorts ?? [],
    filters: settings.filters ?? options.defaultFilters ?? [],
  };
  let state: GridState<T, C> = {
    ...initial,
    columns,
    order: initial,
    blocks: new Map(),
    total: null,
    loading: true,
    failure: null,
    span: { start: 0, count: 0 },
    drafts: noDrafts,
    active: { row: 0, key: columns[0]?.key ?? "" },
    editor: null,
    announcement: "",
  };

  const update = (patch: Partial<GridState<T, C>>) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };

  const orderNow = (): GridOrder => ({ sorts: state.sorts, filters: state.filters });
  const openBook = (source: RowSource<T>, order: GridOrder): Book => ({
    source,
    rows: createRowLoader(source, order, showRows),
    drafts: noDrafts,
  });
  let book = openBook(settings.source, initial);

  const spanFor = (total: number | null): RowSpan => {
    const { top, size, rowSize } = place;
    if (size <= 0 || rowSize <= 0) return state.span;
    const wanted = Math.ceil(size / rowSize) + step + 2 * overscan;
    const count = Math.min(wanted, total ?? wanted);
    const first = Math.floor(top / rowSize / step) * step - overscan;
    const start = Math.max(0, Math.min(first, (total ?? wanted) - count));
    return start === state.span.start && count === state.span.count ? state.span : { start, count };
  };

  function showRows() {
    const { rows } = book;
    const { order, blocks, total } = rows.loaded();
    const swapped = order !== state.order;
    if (swapped) place = { ...place, top: 0 };
    const span = spanFor(total);
    const moved = span !== state.span;
    const last = (total ?? 1) - 1;
    const { active, editor } = state;
    const editedRow = editor ? indexOfRow(blocks, editor.record.id) : undefined;
    const openEditor = editor && editedRow !== undefined ? { ...editor, row: editedRow } : editor;
    const activeId = swapped ? undefined : rowOf(active)?.id;
    const activeRow =
      openEditor?.row ??
      (activeId === undefined ? undefined : indexOfRow(blocks, activeId)) ??
      Math.min(active.row, last);
    update({
      order,
      blocks,
      total,
      span,
      loading: rows.loading(),
      failure: rows.failure(),
      active: active.row === activeRow ? active : { ...active, row: activeRow },
      editor: openEditor,
      ...(rows.failure() && !state.failure && { announcement: t("dataGrid.loadFailed") }),
    });
    if (swapped && editor && editedRow === undefined) settleEditor();
    if (moved) rows.setSpan(span);
  }

  const columnOf = (key: string) => state.columns.find((column) => column.key === key);

  const rowOf = ({ row }: GridCell) => (row === headerRow ? undefined : rowAt(state.blocks, row));

  const shownValue = (column: C, { id, data }: { id: string; data: T }) => {
    const draft = draftAt(state.drafts, { rowId: id, key: column.key });
    return draft ? draft.value : cellValue(column, data);
  };

  const isEditable = (column: C, row: T) =>
    book.source.commit !== undefined &&
    (typeof column.editable === "function" ? column.editable(row) : column.editable === true);

  const textOf = (column: C, value: unknown, row: T) =>
    createCellText(options.locale())(column, value, row);

  const problemOf = (key: string, row: { id: string; data: T }, draft: CellDraft): string => {
    const column = columnOf(key);
    if (draft.status === "rejected") return draft.message;
    if (draft.status !== "conflict" || !column) return t("dataGrid.unsaved");
    const value = textOf(column, draft.current, row.data);
    return value === "" ? t("dataGrid.conflictEmpty") : t("dataGrid.conflict", { value });
  };

  const problemText = (from: Book, { rowId, key }: CellRef) => {
    const draft = draftAt(from.drafts, { rowId, key });
    const status = cellStatus(from.drafts.get(rowId), key);
    if (!draft || status === undefined || status === "saving") return [];
    const column = columnOf(key)?.header ?? key;
    const index = from === book ? indexOfRow(state.blocks, rowId) : undefined;
    return index === undefined
      ? t("dataGrid.outOfView", { column, message: t("dataGrid.unsaved") })
      : t("dataGrid.at", {
          column,
          row: index + 2,
          message: problemOf(key, rowAt(state.blocks, index)!, draft),
        });
  };

  const announceProblems = (from: Book, cells: readonly CellRef[]): Partial<GridState<T, C>> => {
    const said = cells.flatMap((cell) => problemText(from, cell));
    return said.length === 0 ? {} : { announcement: said.join(" ") };
  };

  const setDrafts = (from: Book, drafts: GridDrafts) => {
    from.drafts = drafts;
    if (from === book) state = { ...state, drafts };
  };

  const commit = async (from: Book, edits: readonly CellEdit[]): Promise<readonly EditResult[]> => {
    const results: unknown = await from.source.commit!(edits);
    if (!Array.isArray(results))
      throw new TypeError("commit() must return a result for each edit.");
    return results;
  };

  const save = (from = book) => {
    const { drafts, edits } = startSaving(from.drafts);
    if (edits.length === 0) return;
    setDrafts(from, drafts);
    update({});
    const finish = (results: readonly EditResult[]) => {
      setDrafts(from, finishSaving(from.drafts, edits, results));
      update(announceProblems(from, edits));
      if (results.length >= edits.length) save(from);
    };
    void commit(from, edits).then(
      (results) => {
        const moved = edits.flatMap(({ rowId }, at) => {
          const result = results[at];
          const index = from === book ? indexOfRow(state.blocks, rowId) : undefined;
          return result && "version" in result && index !== undefined
            ? rowAt(state.blocks, index)!.version === result.version
              ? []
              : rowId
            : [];
        });
        if (moved.length === 0) finish(results);
        else from.rows.refresh([...new Set(moved)], () => finish(results));
      },
      () => {
        setDrafts(from, stopSaving(from.drafts, edits));
        update(announceProblems(from, edits));
      },
    );
  };

  const change = (
    column: C,
    row: { id: string; version: string; data: T },
    value: unknown,
    details: ChangeDetails,
    before = cellValue(column, row.data),
  ) => {
    const draft = draftAt(state.drafts, { rowId: row.id, key: column.key });
    const again = draft?.status === "rejected" || draft?.status === "unsaved";
    if (!again && isSame(value, shownValue(column, row))) return;
    const changes: CellChange[] = [
      {
        rowId: row.id,
        key: column.key,
        value,
        before,
        version: row.version,
      },
    ];
    options.onCellsChange?.(changes, details);
    if (details.canceled) return;
    setDrafts(book, editCells(state.drafts, changes));
    update({});
    save();
  };

  const refuse = (problem: string) => {
    if (state.editor) update({ editor: { ...state.editor, problem }, announcement: problem });
    return false;
  };

  const saveEditor = (details: ChangeDetails): boolean => {
    const { editor } = state;
    if (!editor) return true;
    const column = columnOf(editor.key);
    if (!column) {
      update({ editor: null });
      return true;
    }
    const index = indexOfRow(state.blocks, editor.record.id);
    const row = (index !== undefined && rowAt(state.blocks, index)) || editor.record;
    if (editor.incomplete)
      return refuse(t(columnType(column) === "date" ? "dataGrid.invalidDate" : "dataGrid.invalid"));
    const { opened, record } = editor;
    if (editor.text === opened.text) {
      update({ editor: null });
      change(column, row, shownValue(column, row), details);
      return true;
    }
    const reading = readCell(column, editor.text, row.data, t);
    if ("problem" in reading) return refuse(reading.problem);
    update({ editor: null });
    const before = cellValue(column, record.data);
    const now = cellValue(column, row.data);
    if (isSame(now, before) || isSame(now, opened.value))
      change(column, row, reading.value, details);
    else change(column, { ...row, version: record.version }, reading.value, details, before);
    return true;
  };

  const settleEditor = () => {
    const { editor } = state;
    if (!editor || saveEditor(createChange("cell-edit"))) return;
    const column = columnOf(editor.key)?.header ?? editor.key;
    const message = state.editor?.problem ?? "";
    update({
      editor: null,
      announcement: t("dataGrid.dropped", { column, text: editor.text, message }),
    });
  };

  const activate = (cell: GridCell, details: ChangeDetails): boolean => {
    const { active, editor } = state;
    if (editor && (editor.row !== cell.row || editor.key !== cell.key) && !saveEditor(details))
      return false;
    if (active.row !== cell.row || active.key !== cell.key) update({ active: cell });
    return true;
  };

  const open = (typed = false): boolean => {
    const { active } = state;
    const column = columnOf(active.key);
    const row = rowOf(active);
    if (state.editor || !column || !row || !isEditable(column, row.data)) return false;
    const type = columnType(column);
    const value = shownValue(column, row);
    const opened = { text: editText(column, value), value };
    const text = typed && (type === "text" || type === "number") ? "" : opened.text;
    update({ editor: { ...active, record: row, opened, text, incomplete: false, problem: null } });
    return true;
  };

  const clear = (details: ChangeDetails): boolean => {
    const column = columnOf(state.active.key);
    const row = rowOf(state.active);
    if (!column || !row || !isEditable(column, row.data)) return false;
    if (editText(column, shownValue(column, row)) === "") return true;
    const reading = readCell(column, "", row.data, t);
    if ("problem" in reading) update({ announcement: reading.problem });
    else change(column, row, reading.value, details);
    return true;
  };

  const setOrder = (order: Partial<GridOrder>) => {
    update(order);
    book.rows.setOrder(orderNow());
  };

  const toggleSort = (key: string, details: ChangeDetails): boolean => {
    const column = columnOf(key);
    if (!column?.sortable || state.editor) return false;
    const [first] = state.sorts;
    const direction = first?.key === key ? nextDirection[first.direction] : "ascending";
    const sorts: DataTableSort[] = direction ? [{ key, direction }] : [];
    options.onSortChange?.(sorts, details);
    if (details.canceled) return true;
    update({ announcement: sortText(column.header, direction, t) });
    if (controlled.sorts === undefined) setOrder({ sorts });
    return true;
  };

  const move = (key: string, { jump = false, rtl = false } = {}): GridCell | undefined => {
    const { active } = state;
    const column = Math.max(
      0,
      state.columns.findIndex((entry) => entry.key === active.key),
    );
    const { size, rowSize } = place;
    const to = moveInGrid(
      { row: active.row, column },
      { key, jump, rtl },
      {
        rows: state.total ?? 0,
        columns: state.columns.length,
        page: Math.max(1, Math.floor(size / rowSize) - 1 || 1),
      },
    );
    return to && { row: to.row, key: state.columns[to.column]?.key ?? "" };
  };

  const pressInEditor = (key: GridKey, make: ChangeMaker): "done" | undefined => {
    if (key.isComposing) return undefined;
    if (key.key === "Escape") update({ editor: null });
    else if (key.key === "Enter" || key.key === "Tab") {
      if (!saveEditor(make("cell-edit"))) return "done";
      const to = move(
        key.key === "Enter" ? "ArrowDown" : key.shiftKey ? "ArrowLeft" : "ArrowRight",
      );
      if (to) update({ active: to });
    } else return undefined;
    return "done";
  };

  const press = (key: GridKey, make: ChangeMaker, rtl = false): "done" | "typing" | undefined => {
    if (state.editor) return pressInEditor(key, make);
    const { active } = state;
    if (replaces(key)) return open(true) ? "typing" : undefined;
    if (key.altKey || key.shiftKey) return undefined;
    const jump = key.ctrlKey || key.metaKey;
    const to = move(key.key, { jump, rtl });
    if (to) {
      update({ active: to });
      return "done";
    }
    const handled =
      !jump &&
      (key.key === "Enter" && active.row === headerRow
        ? toggleSort(active.key, make("sort-press"))
        : key.key === "Enter" || key.key === "F2"
          ? open()
          : (key.key === "Delete" || key.key === "Backspace") && clear(make("cell-clear")));
    return handled ? "done" : undefined;
  };

  const problem = (): CellProblem | null => {
    const { active } = state;
    const row = rowOf(active);
    const status = row && cellStatus(state.drafts.get(row.id), active.key);
    if (!row || status === undefined || status === "saving") return null;
    const draft = draftAt(state.drafts, { rowId: row.id, key: active.key })!;
    return { ...active, status, message: problemOf(active.key, row, draft) };
  };

  const settleActive = (settle: (drafts: GridDrafts, cells: readonly CellRef[]) => GridDrafts) => {
    const row = rowOf(state.active);
    if (!row) return;
    setDrafts(book, settle(state.drafts, [{ rowId: row.id, key: state.active.key }]));
    update({});
    save();
  };

  return {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect: () => {
      connected = true;
      disconnect = book.rows.connect();
      return () => {
        connected = false;
        disconnect?.();
      };
    },
    update: (next: GridSettings<T, C>) => {
      controlled = next;
      const sorts = next.sorts && !sameSorts(next.sorts, state.sorts) ? next.sorts : state.sorts;
      const filters = next.filters ?? state.filters;
      const reordered = sorts !== state.sorts || filters !== state.filters;
      const replaced = next.source !== book.source;
      const nextColumns = arrangeColumns(next.columns);
      const { editor } = state;
      if (replaced || (editor && !nextColumns.some(({ key }) => key === editor.key)))
        settleEditor();
      else if (reordered) saveEditor(createChange("cell-edit"));
      const { active } = state;
      state = {
        ...state,
        sorts,
        filters,
        columns: nextColumns,
        active: nextColumns.some(({ key }) => key === active.key)
          ? active
          : { ...active, key: nextColumns[0]?.key ?? "" },
      };
      if (replaced) {
        const old = book;
        save(old);
        book = openBook(next.source, orderNow());
        state = { ...state, drafts: noDrafts };
        const left = [...old.drafts].flatMap(([rowId, row]) =>
          [...row.keys()].map((key) => ({ rowId, key })),
        );
        update(announceProblems(old, left));
        disconnect?.();
        book.rows.setSpan(state.span);
        if (connected) disconnect = book.rows.connect();
      } else if (reordered) book.rows.setOrder(orderNow());
      update({});
    },
    measure: (next: Partial<typeof place>) => {
      const { rowSize, top } = place;
      place = { ...place, ...next };
      if (rowSize > 0 && next.top === undefined) place.top = (top / rowSize) * place.rowSize;
      const span = spanFor(state.total);
      if (span === state.span) return;
      update({ span });
      book.rows.setSpan(span);
    },
    topFor: (row: number): number => {
      const { top, size, rowSize } = place;
      if (row === headerRow) return top;
      return Math.max(Math.min(top, row * rowSize), (row + 1) * rowSize - size);
    },
    top: () => place.top,
    activate,
    press,
    open,
    type: (text: string, incomplete: boolean) => {
      if (state.editor) update({ editor: { ...state.editor, text, incomplete, problem: null } });
    },
    saveEditor,
    toggleSort,
    problem,
    keepMine: () => settleActive(keepDrafts),
    discard: () => settleActive(dropDrafts),
    tryAgain: () => {
      update({ announcement: "" });
      save();
    },
    reload: () => book.rows.retry(),
    isEditable,
  };
}

export type Grid<T extends object, C extends GridColumn<T> = GridColumn<T>> = ReturnType<
  typeof createGrid<T, C>
>;
