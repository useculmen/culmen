import { createChange, type ChangeDetails } from "../../change.ts";
import type { DataTableSort } from "../../data-table.ts";
import type { GridFilter } from "../../filter.ts";
import type { StagedChange, StagedChanges } from "../operate/index.ts";
import type { Actor } from "../runs/events.ts";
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
  type CellReading,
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
import { plainLines, type GridLines } from "./lines.ts";
import { headerRow, moveInGrid, reachInGrid, type GridPosition } from "./move.ts";
import {
  cellsIn,
  cellsToText,
  createCopyText,
  createPasteReader,
  loadedRow,
  loadRows,
  mostChanged,
  mostCopied,
  pasteRange,
  rangeBetween,
  textToCells,
  type GridRange,
} from "./range.ts";
import { isSame } from "./same.ts";
import type { CellEdit, EditResult, GridGroup, GridRow, RowSource } from "./source.ts";
import {
  noSuggestions,
  suggestionCount,
  updateSuggestions,
  type GridSuggestions,
} from "./suggestions.ts";
import type { GridColumn } from "./view.ts";

const overscan = 4;

const step = 4;

const cellId = ({ rowId, key }: CellRef) => JSON.stringify([rowId, key]);

const keptSteps = 100;

const saidProblems = 3;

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

export type CellStatus = "saving" | "unsaved" | "rejected" | "conflict" | "suggested";

export interface CellProblem extends GridCell {
  status: Exclude<CellStatus, "saving">;
  message: string;
}

export interface GridState<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  columns: readonly C[];
  sorts: readonly DataTableSort[];
  filters: readonly GridFilter[];
  order: GridOrder;
  groupBy: string | null;
  collapsedGroups: readonly string[];
  blocks: GridBlocks<T>;
  total: number | null;
  lines: GridLines;
  loading: boolean;
  failure: { cause: unknown } | null;
  span: RowSpan;
  drafts: GridDrafts;
  suggestions: GridSuggestions;
  active: GridCell;
  range: { anchor: GridCell; end: GridCell } | null;
  editor: GridEditor<T> | null;
  notice: string;
  announcement: string;
}

export interface GridSettings<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  source: RowSource<T>;
  columns: readonly C[];
  sorts?: readonly DataTableSort[] | undefined;
  filters?: readonly GridFilter[] | undefined;
  groupBy?: string | null | undefined;
  collapsedGroups?: readonly string[] | undefined;
  staged?: StagedChanges | undefined;
}

export interface GridOptions {
  t: GridTranslate;
  locale: () => string | undefined;
  defaultSorts?: readonly DataTableSort[] | undefined;
  defaultFilters?: readonly GridFilter[] | undefined;
  defaultCollapsedGroups?: readonly string[] | undefined;
  onSortChange?: (sorts: readonly DataTableSort[], details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
  onCellsChange?: (changes: readonly CellChange[], details: ChangeDetails) => void;
}

export type GridKey = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "isComposing" | "getModifierState"
>;

export type ChangeMaker = (
  reason: "sort-press" | "group-press" | "cell-edit" | "cell-clear" | "cell-undo" | "cell-redo",
) => ChangeDetails;

interface Step extends CellRef {
  from: unknown;
  to: unknown;
  version: string;
}

const sameSorts = (a: readonly DataTableSort[], b: readonly DataTableSort[]) =>
  a.length === b.length &&
  a.every(({ key, direction }, at) => key === b[at]!.key && direction === b[at]!.direction);

const sameKeys = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key, at) => key === b[at]);

const nextDirection = { ascending: "descending", descending: undefined } as const;

const replaces = (key: GridKey) =>
  key.key.length === 1 &&
  !key.metaKey &&
  ((!key.ctrlKey && !key.altKey) || key.getModifierState("AltGraph"));

export const cellStatus = (
  row: ReadonlyMap<string, CellDraft> | undefined,
  key: string,
  suggestion?: StagedChange,
): CellStatus | undefined => {
  const status = row?.get(key)?.status;
  if (status === undefined && suggestion) return suggestion.saving ? "saving" : "suggested";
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
  let controlled: Pick<
    GridSettings<T, C>,
    "sorts" | "filters" | "collapsedGroups" | "staged"
  > = settings;
  let stopListening: (() => void) | undefined;
  let disconnect: (() => void) | undefined;
  let connected = false;
  let place = { top: 0, size: 0, rowSize: 0 };

  const columns = arrangeColumns(settings.columns);
  const initial = {
    sorts: settings.sorts ?? options.defaultSorts ?? [],
    filters: settings.filters ?? options.defaultFilters ?? [],
    groupBy: settings.groupBy ?? null,
    collapsedGroups: settings.collapsedGroups ?? options.defaultCollapsedGroups ?? [],
  };
  let state: GridState<T, C> = {
    ...initial,
    columns,
    order: initial,
    blocks: new Map(),
    total: null,
    lines: plainLines(0),
    loading: true,
    failure: null,
    span: { start: 0, count: 0 },
    drafts: noDrafts,
    suggestions: noSuggestions,
    active: { row: 0, key: columns[0]?.key ?? "" },
    range: null,
    editor: null,
    notice: "",
    announcement: "",
  };
  let done: (readonly Step[])[] = [];
  let undone: (readonly Step[])[] = [];

  const update = (patch: Partial<GridState<T, C>>) => {
    const moved = patch.active !== undefined && patch.active !== state.active;
    state = { ...state, ...(moved && { range: null, notice: "" }), ...patch };
    for (const listener of listeners) listener();
  };

  const orderNow = (): GridOrder => {
    const { sorts, filters, groupBy, collapsedGroups } = state;
    return { sorts, filters, groupBy, collapsedGroups };
  };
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
    const { order, blocks, total, lines } = rows.loaded();
    const old = state.order;
    const refolded = order !== old && order.collapsedGroups !== old.collapsedGroups;
    const swapped =
      order !== old &&
      (order.sorts !== old.sorts ||
        order.filters !== old.filters ||
        order.groupBy !== old.groupBy ||
        !refolded);
    if (swapped) place = { ...place, top: 0 };
    const span = spanFor(total === null ? null : lines.count);
    const moved = span !== state.span;
    const last = total === null ? 0 : lines.count - 1;
    const lineOf = (id: string) => {
      const index = indexOfRow(blocks, id);
      return index === undefined ? undefined : lines.lineOf(index);
    };
    const { active, editor } = state;
    const editedRow = editor ? lineOf(editor.record.id) : undefined;
    const openEditor = editor && editedRow !== undefined ? { ...editor, row: editedRow } : editor;
    const activeId = swapped ? undefined : rowOf(active)?.id;
    const activeRow =
      openEditor?.row ??
      (activeId === undefined ? undefined : lineOf(activeId)) ??
      Math.min(active.row, last);
    update({
      order,
      blocks,
      total,
      lines,
      span,
      loading: rows.loading(),
      failure: rows.failure(),
      active: active.row === activeRow ? active : { ...active, row: activeRow },
      editor: openEditor,
      ...((swapped || refolded || total !== state.total) && { range: null }),
      ...(rows.failure() && !state.failure && { announcement: t("dataGrid.loadFailed") }),
    });
    if (swapped && editor && editedRow === undefined) settleEditor();
    if (moved || refolded) rows.setSpan(rowsShown());
  }

  const columnOf = (key: string) => state.columns.find((column) => column.key === key);

  const rowsShown = (): RowSpan => {
    const { span, lines, total } = state;
    return total === null || total === lines.count
      ? span
      : lines.rowsIn(span.start, span.start + span.count - 1);
  };

  const rowOf = ({ row }: GridCell) => {
    const index = state.lines.rowAt(row);
    return index === undefined ? undefined : rowAt(state.blocks, index);
  };

  const shownValue = (column: C, { id, data }: { id: string; data: T }) => {
    const draft = draftAt(state.drafts, { rowId: id, key: column.key });
    if (draft) return draft.value;
    const suggestion = state.suggestions.get(id)?.get(column.key);
    return suggestion ? suggestion.after : cellValue(column, data);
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
          row: state.lines.lineOf(index) + 2,
          message: problemOf(key, rowAt(state.blocks, index)!, draft),
        });
  };

  const announceProblems = (from: Book, cells: readonly CellRef[]): Partial<GridState<T, C>> => {
    const said = cells.flatMap((cell) => problemText(from, cell));
    if (said.length === 0) return {};
    const more = said.length - saidProblems;
    return {
      announcement: [
        ...said.slice(0, saidProblems),
        ...(more > 0 ? [t("dataGrid.more", { count: more })] : []),
      ].join(" "),
    };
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

  const person: Actor = { kind: "person", id: "me" };
  const agents = new Map<string, Actor>();

  const noteWriter = (cells: readonly CellRef[], { source, agentId }: ChangeDetails) => {
    for (const cell of cells)
      if (source === "agent") agents.set(cellId(cell), { kind: "agent", id: agentId ?? "agent" });
      else agents.delete(cellId(cell));
  };

  const recordSaved = (from: Book, edits: readonly CellEdit[], results: readonly EditResult[]) => {
    const staged = from === book ? controlled.staged : undefined;
    staged?.record(
      edits.flatMap(({ rowId, key, value }, at) => {
        const result = results[at];
        const draft = draftAt(from.drafts, { rowId, key });
        return result?.status === "saved" && draft
          ? {
              target: rowId,
              key,
              label: columnOf(key)?.header ?? key,
              before: draft.before,
              after: value,
              by: agents.get(cellId({ rowId, key })) ?? person,
              version: result.version,
            }
          : [];
      }),
    );
  };

  const save = (from = book) => {
    const { drafts, edits } = startSaving(from.drafts);
    if (edits.length === 0) return;
    setDrafts(from, drafts);
    update({});
    const finish = (results: readonly EditResult[]) => {
      recordSaved(from, edits, results);
      setDrafts(from, finishSaving(from.drafts, edits, results));
      update(announceProblems(from, edits));
      if (results.length >= edits.length) save(from);
    };
    void commit(from, edits).then(
      (results) => {
        const moved = edits.flatMap(({ rowId }, at) => {
          const result = results[at];
          const row = from === book ? loadedRow(state.blocks, rowId) : undefined;
          return result && "version" in result && row
            ? row.version === result.version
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

  const applyChanges = (
    changes: readonly CellChange[],
    steps: readonly Step[],
    details: ChangeDetails,
  ) => {
    if (changes.length === 0) return;
    options.onCellsChange?.(changes, details);
    if (details.canceled) return;
    const refused = changes.flatMap(({ rowId, key, value, before }) => {
      const suggestion = state.suggestions.get(rowId)?.get(key);
      return suggestion && !suggestion.applied && isSame(value, before) ? suggestion.id : [];
    });
    if (refused.length > 0) void settle("undo", refused);
    noteWriter(changes, details);
    done = [...done, steps].slice(-keptSteps);
    undone = [];
    setDrafts(book, editCells(state.drafts, changes));
    update({});
    save();
  };

  const changeTo = (
    column: C,
    row: { id: string; version: string; data: T },
    value: unknown,
    before = cellValue(column, row.data),
  ): { change: CellChange; step: Step } | undefined => {
    const cell = { rowId: row.id, key: column.key };
    const draft = draftAt(state.drafts, cell);
    const again = draft?.status === "rejected" || draft?.status === "unsaved";
    if (!again && isSame(value, shownValue(column, row))) return undefined;
    const from = draft ? draft.value : cellValue(column, row.data);
    const { version } = row;
    return {
      change: { ...cell, value, before, version },
      step: { ...cell, from, to: value, version },
    };
  };

  const change = (
    column: C,
    row: { id: string; version: string; data: T },
    value: unknown,
    details: ChangeDetails,
    before?: unknown,
  ) => {
    const made = changeTo(column, row, value, before);
    if (made) applyChanges([made.change], [made.step], details);
  };

  const replay = (kind: "undo" | "redo", details: ChangeDetails) => {
    const steps = (kind === "undo" ? done : undone).at(-1);
    if (!steps) {
      const notice = t(kind === "undo" ? "dataGrid.nothingToUndo" : "dataGrid.nothingToRedo");
      update({ notice, announcement: notice });
      return;
    }
    const changes = steps.flatMap(({ rowId, key, from, to, version }): CellChange[] => {
      const [value, now] = kind === "undo" ? [from, to] : [to, from];
      const column = columnOf(key);
      const row = loadedRow(state.blocks, rowId);
      if (!column || !row) return [{ rowId, key, value, before: now, version }];
      if (!isSame(shownValue(column, row), now)) return [];
      const before = cellValue(column, row.data);
      return [{ rowId, key, value, before, version: row.version }];
    });
    if (changes.length > 0) options.onCellsChange?.(changes, details);
    if (details.canceled) return;
    if (kind === "undo") {
      done = done.slice(0, -1);
      undone = [...undone, steps];
    } else {
      undone = undone.slice(0, -1);
      done = [...done, steps];
    }
    if (changes.length === 0) {
      replay(kind, details);
      return;
    }
    const [{ rowId, key }] = changes as [CellChange];
    noteWriter(changes, details);
    const index = indexOfRow(state.blocks, rowId);
    setDrafts(book, editCells(state.drafts, changes));
    update(
      index === undefined || !columnOf(key)
        ? {}
        : { active: { row: state.lines.lineOf(index), key } },
    );
    save();
  };

  const settle = async (kind: "keep" | "undo", ids: readonly string[]) => {
    const { staged } = controlled;
    const from = book;
    if (!staged) return;
    try {
      const settled = await staged[kind](ids);
      if (!from.source.subscribe && settled.length > 0)
        from.rows.refresh([...new Set(settled.map(({ target }) => target))], () => {});
    } catch {
      const notice = t("dataGrid.notSettled");
      update({ notice, announcement: notice });
    }
  };

  const suggestionText = (
    key: string,
    row: { id: string; data: T },
    { by, before, applied, problem }: StagedChange,
  ): string => {
    const column = columnOf(key);
    if (problem?.status === "rejected") return problem.message;
    if (!column) return t("dataGrid.unsaved");
    if (problem) {
      const value = textOf(column, problem.current, row.data);
      return value === "" ? t("dataGrid.conflictEmpty") : t("dataGrid.conflict", { value });
    }
    const name = by.name ?? t("dataGrid.agent");
    const value = textOf(column, applied ? before : cellValue(column, row.data), row.data);
    return value === ""
      ? t("dataGrid.suggestedEmpty", { name })
      : t("dataGrid.suggested", { name, value });
  };

  const listenToStaged = () => {
    stopListening?.();
    const { staged } = controlled;
    state = { ...state, suggestions: noSuggestions };
    const show = (cells: readonly { target: string; key: string }[]) => {
      if (!staged) return;
      const count = suggestionCount(state.suggestions);
      const suggestions = updateSuggestions(state.suggestions, staged, cells);
      const next = suggestionCount(suggestions);
      update({
        suggestions,
        ...(next > count && { announcement: t("dataGrid.suggestions", { count: next }) }),
      });
    };
    stopListening = staged?.subscribe(show);
    show(staged?.changes() ?? []);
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
    const row = loadedRow(state.blocks, editor.record.id) ?? editor.record;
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
    update({
      range: null,
      editor: { ...active, record: row, opened, text, incomplete: false, problem: null },
    });
    return true;
  };

  const position = ({ row, key }: GridCell): GridPosition => ({
    row,
    column: Math.max(
      0,
      state.columns.findIndex((column) => column.key === key),
    ),
  });

  const range = (): GridRange | null =>
    state.range && rangeBetween(position(state.range.anchor), position(state.range.end));

  const chosen = (): GridRange | null => {
    const { active, lines } = state;
    if (active.row === headerRow) return null;
    const area = range() ?? rangeBetween(position(active), position(active));
    const { start, count } = lines.rowsIn(area.top, area.bottom);
    return count === 0 ? null : { ...area, top: start, bottom: start + count - 1 };
  };

  const say = (notice: string) => update({ notice, announcement: notice });

  const withRows = <R>(
    area: GridRange,
    most: number,
    run: (rows: readonly GridRow<T>[]) => R,
  ): R | Promise<R | undefined> | undefined => {
    if (cellsIn(area) > most) {
      say(t("dataGrid.tooMany", { count: most }));
      return undefined;
    }
    const from = book;
    const { order } = state;
    const rows = loadRows(from.source, order, state.blocks, area);
    if (!(rows instanceof Promise)) return run(rows);
    return rows.then(
      (all) => (from === book && order === state.order ? run(all) : undefined),
      () => {
        say(t("dataGrid.loadFailed"));
        return undefined;
      },
    );
  };

  const copy = (): string | Promise<string | undefined> | undefined => {
    const area = chosen();
    if (!area) return undefined;
    const within = state.columns.slice(area.left, area.right + 1);
    const textFor = createCopyText(options.locale());
    return withRows(area, mostCopied, (rows) => {
      update({ announcement: t("dataGrid.copied", { count: cellsIn(area) }) });
      return cellsToText(
        rows.map((row) =>
          within.map((column) => textFor(column, shownValue(column, row), row.data)),
        ),
      );
    });
  };

  const changeArea = (
    area: GridRange,
    read: (column: C, row: T, at: GridPosition) => CellReading | undefined,
    details: ChangeDetails,
  ) => {
    const within = state.columns.slice(area.left, area.right + 1);
    return withRows(area, mostChanged, (rows) => {
      let refused = 0;
      const made = rows.flatMap((row, down) =>
        within.flatMap((column, along) => {
          const reading = read(column, row.data, { row: down, column: along });
          if (!reading) return [];
          if (isEditable(column, row.data) && "value" in reading)
            return changeTo(column, row, reading.value) ?? [];
          refused += 1;
          return [];
        }),
      );
      applyChanges(
        made.map(({ change: entry }) => entry),
        made.map(({ step: entry }) => entry),
        details,
      );
      return refused;
    });
  };

  const paste = (text: string, details: ChangeDetails) => {
    const from = chosen();
    const { active } = state;
    if (!from || text === "" || !book.source.commit) return;
    const cells = textToCells(text);
    const area = pasteRange(from, cells);
    const bottom = Math.min(area.bottom, state.total! - 1);
    const right = Math.min(area.right, state.columns.length - 1);
    const shown = { ...area, bottom, right };
    const width = Math.max(...cells.map((line) => line.length));
    const readText = createPasteReader(t, options.locale());
    const beyond = cellsIn(area) - cellsIn(shown);
    const first = state.columns[area.left]!.key;
    const last = state.columns[right]!.key;
    const finish = (refused: number | undefined) => {
      if (refused === undefined || details.canceled) return;
      if (state.active === active && cellsIn(shown) > 1)
        select(
          { row: state.lines.lineOf(area.top), key: first },
          { row: state.lines.lineOf(bottom), key: last },
        );
      const count = refused + beyond;
      if (count > 0) say(t("dataGrid.leftOut", { count }));
    };
    const refused = changeArea(
      shown,
      (column, row, at) => {
        const value = cells[at.row % cells.length]![at.column % width];
        return value === undefined ? undefined : readText(column, value, row);
      },
      details,
    );
    if (refused instanceof Promise) void refused.then(finish);
    else finish(refused);
  };

  const clear = (details: ChangeDetails): boolean => {
    if (state.range) {
      const area = chosen();
      if (!area) return false;
      const finish = (count: number | undefined) => {
        if (count && !details.canceled) say(t("dataGrid.leftOut", { count }));
      };
      const refused = changeArea(area, (column, row) => readCell(column, "", row, t), details);
      if (refused instanceof Promise) void refused.then(finish);
      else finish(refused);
      return true;
    }
    const column = columnOf(state.active.key);
    const row = rowOf(state.active);
    if (!column || !row || !isEditable(column, row.data)) return false;
    if (editText(column, shownValue(column, row)) === "") return true;
    const reading = readCell(column, "", row.data, t);
    if ("problem" in reading) update({ announcement: reading.problem });
    else change(column, row, reading.value, details);
    return true;
  };

  const select = (anchor: GridCell, end: GridCell) => {
    const same = anchor.row === end.row && anchor.key === end.key;
    update({ range: same ? null : { anchor, end } });
  };

  const extendTo = (end: GridCell): boolean => {
    const { active, range: from } = state;
    if (active.row === headerRow || end.row === headerRow || state.editor) return false;
    if (from?.end.row !== end.row || from.end.key !== end.key) select(from?.anchor ?? active, end);
    return true;
  };

  const saySelected = () => {
    const area = range();
    if (!area) return;
    const announcement = t("dataGrid.selected", {
      first: state.columns[area.left]!.header,
      top: area.top + 2,
      last: state.columns[area.right]!.header,
      bottom: area.bottom + 2,
    });
    update({ announcement });
  };

  const setOrder = (order: Partial<GridOrder>) => {
    update(order);
    book.rows.setOrder(orderNow());
  };

  const toggleGroup = ({ key }: GridGroup, details: ChangeDetails) => {
    if (state.editor && !saveEditor(details)) return;
    const { collapsedGroups } = state;
    const next = collapsedGroups.includes(key)
      ? collapsedGroups.filter((entry) => entry !== key)
      : [...collapsedGroups, key];
    options.onCollapsedGroupsChange?.(next, details);
    if (details.canceled || controlled.collapsedGroups !== undefined) return;
    update({ collapsedGroups: next });
    book.rows.setOrder(orderNow(), true);
  };

  const pressOnGroup = (group: GridGroup, key: GridKey, make: ChangeMaker, rtl: boolean) => {
    const isClosed = state.collapsedGroups.includes(group.key);
    const wanted = isClosed !== rtl ? "ArrowRight" : "ArrowLeft";
    if (key.key !== "Enter" && key.key !== " " && key.key !== wanted) return undefined;
    toggleGroup(group, make("group-press"));
    return "done" as const;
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

  const cellAt = (to: GridPosition | undefined): GridCell | undefined =>
    to && { row: to.row, key: state.columns[to.column]?.key ?? "" };

  const gridSize = () => ({
    rows: state.lines.count,
    columns: state.columns.length,
    page: Math.max(1, Math.floor(place.size / place.rowSize) - 1 || 1),
  });

  const move = (key: string, { jump = false, rtl = false } = {}): GridCell | undefined =>
    cellAt(moveInGrid(position(state.active), { key, jump, rtl }, gridSize()));

  const pressForRange = (
    key: GridKey,
    make: ChangeMaker,
    rtl: boolean,
  ): "done" | "held" | undefined => {
    const jump = key.ctrlKey || key.metaKey;
    const letter = key.key.toLowerCase();
    if (jump && !key.altKey && (letter === "z" || letter === "y")) {
      const redo = letter === "y" || key.shiftKey;
      replay(redo ? "redo" : "undo", make(redo ? "cell-redo" : "cell-undo"));
      return "done";
    }
    if (key.altKey) return undefined;
    if (key.key === "Escape" && state.range) {
      update({ range: null });
      return "held";
    }
    const { active, lines } = state;
    const total = lines.count;
    const first = state.columns[0]?.key;
    const last = state.columns.at(-1)?.key;
    if (active.row === headerRow || !total || first === undefined || last === undefined)
      return undefined;
    const { anchor, end } = state.range ?? { anchor: active, end: active };
    const hold = (from: GridCell, to: GridCell) => {
      select(from, to);
      saySelected();
      return "held" as const;
    };
    if (jump && !key.shiftKey && letter === "a")
      return hold({ row: 0, key: first }, { row: total - 1, key: last });
    if (key.key === " " && key.shiftKey && !jump)
      return hold({ row: anchor.row, key: first }, { row: end.row, key: last });
    if (key.key === " " && jump && !key.shiftKey)
      return hold({ row: 0, key: anchor.key }, { row: total - 1, key: end.key });
    if (!key.shiftKey) return undefined;
    const to = cellAt(reachInGrid(position(end), { key: key.key, jump, rtl }, gridSize()));
    if (!to || !extendTo(to)) return undefined;
    saySelected();
    return "done";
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

  const press = (
    key: GridKey,
    make: ChangeMaker,
    rtl = false,
  ): "done" | "held" | "typing" | undefined => {
    if (state.editor) return pressInEditor(key, make);
    const { active } = state;
    if (state.notice !== "") update({ notice: "" });
    const ranged = pressForRange(key, make, rtl);
    if (ranged) return ranged;
    const group = state.lines.groupAt(active.row);
    const isPlain = !key.altKey && !key.shiftKey && !key.ctrlKey && !key.metaKey;
    const toggled = group && isPlain ? pressOnGroup(group, key, make, rtl) : undefined;
    if (toggled) return toggled;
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
    const suggestion = row && state.suggestions.get(row.id)?.get(active.key);
    const status = row && cellStatus(state.drafts.get(row.id), active.key, suggestion);
    if (!row || status === undefined || status === "saving") return null;
    if (status === "suggested")
      return { ...active, status, message: suggestionText(active.key, row, suggestion!) };
    const draft = draftAt(state.drafts, { rowId: row.id, key: active.key })!;
    return { ...active, status, message: problemOf(active.key, row, draft) };
  };

  const settleSuggestion = (kind: "keep" | "undo") => {
    const row = rowOf(state.active);
    const suggestion = row && state.suggestions.get(row.id)?.get(state.active.key);
    if (suggestion) void settle(kind, [suggestion.id]);
  };

  const settleSuggestions = (kind: "keep" | "undo") => {
    const ids = [...state.suggestions.values()].flatMap((row) =>
      [...row.values()].map(({ id }) => id),
    );
    if (ids.length > 0) void settle(kind, ids);
  };

  const settleActive = (apply: (drafts: GridDrafts, cells: readonly CellRef[]) => GridDrafts) => {
    const row = rowOf(state.active);
    if (!row) return;
    setDrafts(book, apply(state.drafts, [{ rowId: row.id, key: state.active.key }]));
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
      listenToStaged();
      disconnect = book.rows.connect();
      return () => {
        connected = false;
        stopListening?.();
        disconnect?.();
      };
    },
    update: (next: GridSettings<T, C>) => {
      const restaged = next.staged !== controlled.staged;
      controlled = next;
      if (restaged && connected) listenToStaged();
      const sorts = next.sorts && !sameSorts(next.sorts, state.sorts) ? next.sorts : state.sorts;
      const filters = next.filters ?? state.filters;
      const groupBy = next.groupBy ?? null;
      const collapsedGroups =
        next.collapsedGroups && !sameKeys(next.collapsedGroups, state.collapsedGroups)
          ? next.collapsedGroups
          : state.collapsedGroups;
      const reordered =
        sorts !== state.sorts || filters !== state.filters || groupBy !== state.groupBy;
      const refolded = collapsedGroups !== state.collapsedGroups;
      const replaced = next.source !== book.source;
      const nextColumns = arrangeColumns(next.columns);
      const { editor } = state;
      if (replaced || (editor && !nextColumns.some(({ key }) => key === editor.key)))
        settleEditor();
      else if (reordered || refolded) saveEditor(createChange("cell-edit"));
      const { active } = state;
      state = {
        ...state,
        sorts,
        filters,
        groupBy,
        collapsedGroups,
        columns: nextColumns,
        range:
          nextColumns.length === state.columns.length &&
          nextColumns.every(({ key }, at) => key === state.columns[at]!.key)
            ? state.range
            : null,
        active: nextColumns.some(({ key }) => key === active.key)
          ? active
          : { ...active, key: nextColumns[0]?.key ?? "" },
      };
      if (replaced) {
        const old = book;
        save(old);
        book = openBook(next.source, orderNow());
        state = { ...state, drafts: noDrafts, range: null };
        done = [];
        undone = [];
        const left = [...old.drafts].flatMap(([rowId, row]) =>
          [...row.keys()].map((key) => ({ rowId, key })),
        );
        update(announceProblems(old, left));
        disconnect?.();
        book.rows.setSpan(rowsShown());
        if (connected) disconnect = book.rows.connect();
      } else if (reordered || refolded) book.rows.setOrder(orderNow(), !reordered);
      update({});
    },
    measure: (next: Partial<typeof place>) => {
      const { rowSize, top } = place;
      place = { ...place, ...next };
      if (rowSize > 0 && next.top === undefined) place.top = (top / rowSize) * place.rowSize;
      const span = spanFor(state.total === null ? null : state.lines.count);
      if (span === state.span) return;
      update({ span });
      book.rows.setSpan(rowsShown());
    },
    topFor: (row: number): number => {
      const { top, size, rowSize } = place;
      if (row === headerRow) return top;
      return Math.max(Math.min(top, row * rowSize), (row + 1) * rowSize - size);
    },
    top: () => place.top,
    activate,
    extendTo,
    collapse: () => {
      if (state.range) update({ range: null });
    },
    range,
    copy,
    copyFailed: () => {
      if (state.notice === "") say(t("dataGrid.copyFailed"));
    },
    paste,
    clear,
    press,
    open,
    type: (text: string, incomplete: boolean) => {
      if (state.editor) update({ editor: { ...state.editor, text, incomplete, problem: null } });
    },
    saveEditor,
    toggleSort,
    toggleGroup,
    groupLabel: ({ key, value }: GridGroup): string => {
      const column = columnOf(state.groupBy ?? "");
      const given = value === undefined ? key : value;
      const text =
        column && !column.format
          ? createCellText(options.locale())(column, given, {} as T)
          : String(given ?? "");
      return text || t("dataGrid.groupEmpty");
    },
    problem,
    keepSuggestion: () => settleSuggestion("keep"),
    undoSuggestion: () => settleSuggestion("undo"),
    keepSuggestions: () => settleSuggestions("keep"),
    undoSuggestions: () => settleSuggestions("undo"),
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
