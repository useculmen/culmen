import { isComposingKey } from "../../composing.ts";
import { createChange, type ChangeDetails } from "../../change.ts";
import type { DataTableSort } from "../../data-table.ts";
import type { FilterRule } from "../../filter.ts";
import type { Reference, ReferenceHidden } from "../../reference.ts";
import { letterOf } from "../../letter-key.ts";
import { columnsMessages } from "../../messages/columns.ts";
import { translateGroup } from "../../translate.ts";
import {
  columnActions,
  moveColumn as movedOrder,
  orderOf,
  widthStep,
  withWidth,
  type ColumnWidths,
} from "../columns/arrange.ts";
import {
  columnMenuChoices,
  columnMovedText,
  columnResizedText,
  type ColumnMenuChoice,
  type ColumnTranslate,
} from "../columns/text.ts";
import type { StagedChange, StagedChanges } from "../operate/index.ts";
import type { ExportFormat, ExportRequest, ExportTable } from "../export/index.ts";
import type { Actor } from "../runs/events.ts";
import {
  blockSize,
  createRowLoader,
  indexOfRow,
  rowAt,
  type GridBlocks,
  type RowLoader,
  type RowSpan,
} from "./blocks.ts";
import {
  arrangeColumns,
  cellValue,
  columnAlign,
  columnTitle,
  columnType,
  createCellText,
  editText,
  headerRows,
  readCell,
  sortText,
  widthOfColumn,
  type CellReading,
  type ColumnControls,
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
  loadedRows,
  mostChanged,
  mostCopied,
  pasteRange,
  readRows,
  rangeBetween,
  textToCells,
  widthOf,
  type GridRange,
} from "./range.ts";
import { isSame } from "./same.ts";
import {
  labelOfCells,
  mostReferred,
  referredCells,
  targetOf,
  versionOfCells,
  type ReferredCells,
} from "./refer.ts";
import { createRowScroll, type ShownRows } from "./scroll.ts";
import type {
  CellEdit,
  EditResult,
  GridGroup,
  GridOrder,
  GridRow,
  RowLocation,
  RowSource,
} from "./source.ts";
import { noStagedCells, stagedCount, updateStagedCells, type StagedCells } from "./staged-cells.ts";
import type { GridColumn } from "./view.ts";

const overscan = 4;

const step = 4;

const cellId = ({ rowId, key }: CellRef) => JSON.stringify([rowId, key]);

const keptSteps = 100;

const saidProblems = 3;

const readAttempts = 3;

const revealAttempts = 5;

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

export type ColumnDrag =
  | { kind: "resize"; key: string; widths: ColumnWidths }
  | { kind: "move"; key: string; over?: string; side?: "before" | "after" };

export type { ColumnMenuChoice };

export interface ColumnMenu {
  key: string;
  choices: readonly ColumnMenuChoice[];
}

export type CellStatus = "saving" | "unsaved" | "rejected" | "conflict" | "staged";

export interface CellProblem extends GridCell {
  status: Exclude<CellStatus, "saving">;
  message: string;
}

export interface GridState<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  columns: readonly C[];
  columnOrder: readonly string[];
  columnWidths: ColumnWidths;
  columnDrag: ColumnDrag | null;
  sorts: readonly DataTableSort[];
  filters: readonly FilterRule[];
  order: GridOrder;
  groupBy: string | null;
  collapsedGroups: readonly string[];
  blocks: GridBlocks<T>;
  total: number | null;
  lines: GridLines;
  loading: boolean;
  failure: { cause: unknown } | null;
  span: RowSpan;
  shownRows: ShownRows;
  drafts: GridDrafts;
  stagedCells: StagedCells;
  active: GridCell;
  range: { anchor: GridCell; end: GridCell } | null;
  editor: GridEditor<T> | null;
  referred: ReferredCells | null;
  notice: string;
  announcement: string;
}

export interface GridSettings<T extends object, C extends GridColumn<T> = GridColumn<T>> {
  source: RowSource<T>;
  columns: readonly C[];
  columnOrder?: readonly string[] | undefined;
  columnWidths?: ColumnWidths | undefined;
  sorts?: readonly DataTableSort[] | undefined;
  filters?: readonly FilterRule[] | undefined;
  groupBy?: string | null | undefined;
  collapsedGroups?: readonly string[] | undefined;
  staged?: StagedChanges | undefined;
}

export interface GridOptions {
  t: GridTranslate;
  columnText?: ColumnTranslate | undefined;
  locale: () => string | undefined;
  defaultColumnOrder?: readonly string[] | undefined;
  defaultColumnWidths?: ColumnWidths | undefined;
  defaultSorts?: readonly DataTableSort[] | undefined;
  defaultFilters?: readonly FilterRule[] | undefined;
  defaultCollapsedGroups?: readonly string[] | undefined;
  onColumnOrderChange?: (order: string[], details: ChangeDetails) => void;
  onColumnWidthsChange?: (widths: Record<string, number>, details: ChangeDetails) => void;
  onSortChange?: (sorts: readonly DataTableSort[], details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
  onCellsChange?: (changes: readonly CellChange[], details: ChangeDetails) => void;
}

export type GridKey = Pick<
  KeyboardEvent,
  | "key"
  | "code"
  | "ctrlKey"
  | "metaKey"
  | "altKey"
  | "shiftKey"
  | "isComposing"
  | "getModifierState"
> &
  Partial<Pick<KeyboardEvent, "keyCode">>;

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

const sameWidths = (a: ColumnWidths, b: ColumnWidths) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

const nextDirection = { ascending: "descending", descending: undefined } as const;

const replaces = (key: GridKey) =>
  key.key.length === 1 &&
  !key.metaKey &&
  ((!key.ctrlKey && !key.altKey) || key.getModifierState("AltGraph"));

export const cellStatus = (
  row: ReadonlyMap<string, CellDraft> | undefined,
  key: string,
  proposed?: StagedChange,
): CellStatus | undefined => {
  const status = row?.get(key)?.status;
  if (status === undefined && proposed) return proposed.saving ? "saving" : "staged";
  return status === "unsaved" && [...row!.values()].some((draft) => draft.status === "saving")
    ? "saving"
    : status;
};

export function createGrid<T extends object, C extends GridColumn<T> = GridColumn<T>>(
  settings: GridSettings<T, C>,
  options: GridOptions,
) {
  const { t, columnText = translateGroup(columnsMessages) } = options;
  const listeners = new Set<() => void>();
  interface Book {
    source: RowSource<T>;
    rows: RowLoader<T>;
    drafts: GridDrafts;
  }
  let controlled: Pick<
    GridSettings<T, C>,
    "columns" | "columnOrder" | "columnWidths" | "sorts" | "filters" | "collapsedGroups" | "staged"
  > = settings;
  let stopListening: (() => void) | undefined;
  let disconnect: (() => void) | undefined;
  let connected = false;
  let place = { size: 0, rowSize: 0 };
  const scroll = createRowScroll();

  const initialOrder = settings.columnOrder ?? options.defaultColumnOrder ?? [];
  const columns = arrangeColumns(settings.columns, initialOrder);
  const initial = {
    sorts: settings.sorts ?? options.defaultSorts ?? [],
    filters: settings.filters ?? options.defaultFilters ?? [],
    groupBy: settings.groupBy ?? null,
    collapsedGroups: settings.collapsedGroups ?? options.defaultCollapsedGroups ?? [],
  };
  let state: GridState<T, C> = {
    ...initial,
    columns,
    columnOrder: initialOrder,
    columnWidths: settings.columnWidths ?? options.defaultColumnWidths ?? {},
    columnDrag: null,
    order: initial,
    blocks: new Map(),
    total: null,
    lines: plainLines(0),
    loading: true,
    failure: null,
    span: { start: 0, count: 0 },
    shownRows: scroll.shownRows(),
    drafts: noDrafts,
    stagedCells: noStagedCells,
    active: { row: 0, key: columns[0]?.key ?? "" },
    range: null,
    editor: null,
    referred: null,
    notice: "",
    announcement: "",
  };
  let done: (readonly Step[])[] = [];
  let undone: (readonly Step[])[] = [];
  let isRowGone = false;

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
    const { size, rowSize } = place;
    if (size <= 0 || rowSize <= 0) return state.span;
    const wanted = Math.ceil(size / rowSize) + step + 2 * overscan;
    const count = Math.min(wanted, total ?? wanted);
    const first = Math.floor(scroll.top() / rowSize / step) * step - overscan;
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
    if (swapped) scroll.moveTo(0);
    scroll.resize({ rows: lines.count, rowSize: place.rowSize, view: place.size });
    const span = spanFor(total === null ? null : lines.count);
    const moved = span !== state.span;
    const last = total === null ? 0 : lines.count - 1;
    const lineOf = (id: string) => {
      const index = indexOfRow(blocks, id);
      return index === undefined ? undefined : lines.lineOf(index);
    };
    const { active, editor, lines: oldLines } = state;
    const parentOf = (line: number) => {
      let { level } = rowOf({ row: line, key: "" })?.outline ?? {};
      for (let above = line - 1; level !== undefined && level > 1; above -= 1) {
        const row = rowOf({ row: above, key: "" });
        if (!row) return undefined;
        if ((row.outline?.level ?? level) >= level) continue;
        const found = lineOf(row.id);
        if (found !== undefined) return found;
        ({ level } = row.outline!);
      }
      return undefined;
    };
    const follow = (line: number, id: string | undefined) => {
      const found = id === undefined ? undefined : lineOf(id);
      if (found !== undefined) return { line: found, isHidden: false };
      const parent = refolded ? parentOf(line) : undefined;
      if (parent !== undefined) return { line: parent, isHidden: true };
      const linePlace = refolded || id === undefined ? oldLines.placeOf(line) : undefined;
      return linePlace && lines.find(linePlace);
    };
    const edited = editor && !swapped ? follow(editor.row, editor.record.id) : undefined;
    const editedRow = edited?.line ?? (editor ? lineOf(editor.record.id) : undefined);
    const openEditor = editor && editedRow !== undefined ? { ...editor, row: editedRow } : editor;
    const activeRow =
      openEditor?.row ??
      (swapped ? undefined : follow(active.row, rowOf(active)?.id)?.line) ??
      Math.min(active.row, last);
    const keepsRange =
      !swapped && !refolded && lines.shape === oldLines.shape && hasSameRows(blocks);
    const movedRange =
      keepsRange || swapped || refolded ? null : followRange(blocks, (row) => lines.lineOf(row));
    const activeId = rowOf(active)?.id;
    isRowGone ||=
      !swapped &&
      !refolded &&
      !openEditor &&
      activeId !== undefined &&
      lineOf(activeId) === undefined &&
      rowAt(blocks, lines.rowAt(activeRow) ?? -1) !== undefined;
    update({
      order,
      blocks,
      total,
      lines,
      span,
      shownRows: scroll.shownRows(),
      loading: rows.loading(),
      failure: rows.failure(),
      active: active.row === activeRow ? active : { ...active, row: activeRow },
      editor: openEditor,
      ...(!keepsRange && { range: movedRange }),
      ...(rows.failure() && !state.failure && { announcement: t("dataGrid.loadFailed") }),
    });
    if (editor && ((swapped && editedRow === undefined) || edited?.isHidden)) settleEditor();
    if (moved || refolded) rows.setSpan(rowsShown());
  }

  const hasSameRows = (blocks: GridBlocks<T>) => {
    const area = state.range && blocks !== state.blocks ? chosen() : null;
    if (!area) return true;
    return [...state.blocks].every(([block, rows]) => {
      const now = blocks.get(block);
      const first = block * blockSize;
      return (
        !now ||
        now === rows ||
        rows.every(
          ({ id }, at) => first + at < area.top || first + at > area.bottom || now[at]?.id === id,
        )
      );
    });
  };

  const followRange = (blocks: GridBlocks<T>, lineOfRow: (row: number) => number) => {
    const area = state.range && chosen();
    const rows = area && loadedRows(state.blocks, area);
    const from = rows?.[0] && indexOfRow(blocks, rows[0].id);
    if (from === undefined || !rows!.every(({ id }, at) => rowAt(blocks, from + at)?.id === id))
      return null;
    const { anchor, end } = state.range!;
    const moved = (cell: GridCell) => {
      const row = state.lines.rowAt(cell.row);
      return row === undefined ? null : { ...cell, row: lineOfRow(row - area!.top + from) };
    };
    const [start, stop] = [moved(anchor), moved(end)];
    return start && stop && { anchor: start, end: stop };
  };

  const columnOf = (key: string) => state.columns.find((column) => column.key === key);

  const titleOf = (key: string) => {
    const column = columnOf(key);
    return column ? columnTitle(column) : key;
  };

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
    const proposed = state.stagedCells.get(id)?.get(column.key);
    return proposed ? proposed.after : cellValue(column, data);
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
    const column = titleOf(key);
    const index = from === book ? indexOfRow(state.blocks, rowId) : undefined;
    return index === undefined
      ? t("dataGrid.outOfView", { column, message: t("dataGrid.unsaved") })
      : t("dataGrid.at", {
          column,
          row: state.lines.lineOf(index) + 1 + headerRows(state.columns),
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
  const replayed = new Set<string>();
  const held = new Set<string>();

  const noteWriter = (cells: readonly CellRef[], { source, agentId }: ChangeDetails) => {
    for (const cell of cells)
      if (source === "agent") agents.set(cellId(cell), { kind: "agent", id: agentId ?? "agent" });
      else agents.delete(cellId(cell));
  };

  const recordSaved = (from: Book, edits: readonly CellEdit[], results: readonly EditResult[]) => {
    const staged = from === book ? controlled.staged : undefined;
    staged?.record(
      edits.flatMap(({ rowId, key, value, by }, at) => {
        const result = results[at];
        const draft = draftAt(from.drafts, { rowId, key });
        return result?.status === "saved" && draft
          ? {
              target: rowId,
              key,
              label: titleOf(key),
              before: draft.before,
              after: value,
              by: by ?? person,
              version: result.version,
            }
          : [];
      }),
    );
  };

  const save = (from = book) => {
    const { drafts, edits: started } = startSaving(from.drafts);
    const edits = started.map((edit) => ({ ...edit, by: agents.get(cellId(edit)) ?? person }));
    if (edits.length === 0) return;
    setDrafts(from, drafts);
    update({});
    const finish = (results: readonly EditResult[]) => {
      recordSaved(from, edits, results);
      const settled = finishSaving(from.drafts, edits, results);
      const outdated = edits.filter(
        (edit) => replayed.has(cellId(edit)) && draftAt(settled, edit)?.status === "conflict",
      );
      for (const edit of edits) replayed.delete(cellId(edit));
      setDrafts(from, dropDrafts(settled, outdated));
      const problems = announceProblems(from, edits);
      const notice =
        from === book && outdated.length > 0
          ? t("dataGrid.leftAlone", { count: outdated.length })
          : null;
      update(
        notice === null
          ? problems
          : { notice, announcement: [notice, problems.announcement].filter(Boolean).join(" ") },
      );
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
    made: readonly { change: CellChange; step: Step }[],
    details: ChangeDetails,
  ) => {
    const refused = new Map(
      made.flatMap((entry) => {
        const { rowId, key, value, before } = entry.change;
        const proposed = state.stagedCells.get(rowId)?.get(key);
        const isRefusal = proposed && !proposed.applied && isSame(value, before);
        return isRefusal ? [[entry, proposed.id] as const] : [];
      }),
    );
    const kept = made.filter(
      (entry) => !refused.has(entry) || draftAt(state.drafts, entry.change) !== undefined,
    );
    const changes = kept.map(({ change: entry }) => entry);
    if (changes.length > 0) options.onCellsChange?.(changes, details);
    if (details.canceled) return;
    if (refused.size > 0) void settle("undo", [...refused.values()]);
    if (changes.length === 0) return;
    noteWriter(changes, details);
    for (const cell of changes) replayed.delete(cellId(cell));
    done = [...done, kept.map(({ step: entry }) => entry)].slice(-keptSteps);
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
    if (made) applyChanges([made], details);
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
      const before = cellValue(column, row.data);
      const draft = draftAt(state.drafts, { rowId, key });
      if (!isSame(draft ? draft.value : before, now)) return [];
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
    for (const cell of changes) replayed.add(cellId(cell));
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
    const asked = new Set(ids);
    const written = [...state.stagedCells.values()].flatMap((row) =>
      [...row.values()].filter(({ id, applied }) => asked.has(id) && applied === (kind === "undo")),
    );
    const names = written.map(({ target, key }) => cellId({ rowId: target, key }));
    for (const name of names) held.add(name);
    const release = () => {
      for (const name of names) held.delete(name);
      if (staged === controlled.staged) showStaged(staged, written);
    };
    try {
      await staged[kind](ids);
      if (written.length === 0 || from !== book) release();
      else from.rows.refresh([...new Set(written.map(({ target }) => target))], release);
    } catch {
      release();
      say(t("dataGrid.notSettled"));
    }
  };

  const showStaged = (staged: StagedChanges, cells: readonly { target: string; key: string }[]) => {
    const count = stagedCount(state.stagedCells);
    const shown = cells.filter(
      ({ target, key }) =>
        !held.has(cellId({ rowId: target, key })) || staged.waitingAt(target, key) !== undefined,
    );
    const stagedCells = updateStagedCells(state.stagedCells, staged, shown);
    const next = stagedCount(stagedCells);
    update({
      stagedCells,
      ...(next > count && { announcement: t("dataGrid.stagedCount", { count: next }) }),
    });
  };

  const stagedText = (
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
      ? t("dataGrid.stagedEmpty", { name })
      : t("dataGrid.staged", { name, value });
  };

  const listenToStaged = () => {
    stopListening?.();
    stopListening = undefined;
    held.clear();
    const { staged } = controlled;
    state = { ...state, stagedCells: noStagedCells };
    if (!staged) return;
    stopListening = staged.subscribe((cells) => showStaged(staged, cells));
    showStaged(staged, staged.changes());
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
    const column = titleOf(editor.key);
    const message = state.editor?.problem ?? "";
    update({
      editor: null,
      announcement: t("dataGrid.dropped", { column, text: editor.text, message }),
    });
  };

  const arrive = () => {
    isRowGone = false;
  };

  const goTo = (active: GridCell) => {
    arrive();
    update({ active });
  };

  const activate = (cell: GridCell, details: ChangeDetails): boolean => {
    const { active, editor } = state;
    if (editor && (editor.row !== cell.row || editor.key !== cell.key) && !saveEditor(details))
      return false;
    if (active.row !== cell.row || active.key !== cell.key) goTo(cell);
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
    arrive();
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

  const refusesInNextRow = () => {
    const message = t("dataGrid.rowGone");
    if (isRowGone && state.notice !== message) say(message);
    return isRowGone;
  };

  const withRows = <R>(
    area: GridRange,
    most: number,
    outdated: "dataGrid.nothingChanged" | "dataGrid.notCopied" | "dataGrid.notReferred",
    run: (rows: readonly GridRow<T>[]) => R,
  ): R | Promise<R | undefined> | undefined => {
    if (cellsIn(area) > most) {
      say(t("dataGrid.tooMany", { count: most }));
      return undefined;
    }
    const from = book;
    const { order, lines } = state;
    const loaded = loadedRows(state.blocks, area);
    if (loaded) return run(loaded);
    const isCurrent = () =>
      from === book && order === state.order && lines.shape === state.lines.shape;
    const read = async () => {
      for (let tries = 0; tries < readAttempts && isCurrent(); tries += 1) {
        const seen = from.rows.changes();
        const rows = await readRows(from.source, order, area);
        if (!rows || seen !== from.rows.changes()) continue;
        if (!isCurrent()) break;
        const matches = rows.every(({ id }, at) => {
          const shown = rowAt(state.blocks, area.top + at);
          return !shown || shown.id === id;
        });
        if (matches) return run(rows);
        from.rows.renew();
        break;
      }
      say(t(outdated));
      return undefined;
    };
    return read().catch(() => {
      say(t("dataGrid.loadFailed"));
      return undefined;
    });
  };

  const changeRows = (
    rows: readonly GridRow<T>[],
    within: readonly C[],
    read: (column: C, row: GridRow<T>, at: GridPosition) => CellReading | undefined,
    details: ChangeDetails,
  ): number => {
    let refused = 0;
    const made = rows.flatMap((row, down) =>
      within.flatMap((column, along) => {
        const reading = read(column, row, { row: down, column: along });
        if (!reading) return [];
        if (isEditable(column, row.data) && "value" in reading)
          return changeTo(column, row, reading.value) ?? [];
        refused += 1;
        return [];
      }),
    );
    applyChanges(made, details);
    return refused;
  };

  const columnsIn = ({ left, right }: GridRange) => state.columns.slice(left, right + 1);

  const sayLeftOut = (count: number | undefined, details: ChangeDetails) => {
    if (count && !details.canceled) say(t("dataGrid.leftOut", { count }));
  };

  const clearRows = (
    rows: readonly GridRow<T>[],
    within: readonly C[],
    details: ChangeDetails,
  ): number =>
    changeRows(
      rows,
      within,
      (column, row) =>
        editText(column, shownValue(column, row)) === ""
          ? undefined
          : readCell(column, "", row.data, t),
      details,
    );

  const cut = ():
    | { text: string | Promise<string | undefined>; clear: (details: ChangeDetails) => void }
    | undefined => {
    const area = chosen();
    if (!area || refusesInNextRow()) return undefined;
    const from = book;
    const within = columnsIn(area);
    const textFor = createCopyText(options.locale());
    let copied: readonly GridRow<T>[] = [];
    const text = withRows(area, mostCopied, "dataGrid.notCopied", (rows) => {
      copied = rows;
      update({ announcement: t("dataGrid.copied", { count: cellsIn(area) }) });
      return cellsToText(
        rows.map((row) =>
          within.map((column) => textFor(column, shownValue(column, row), row.data)),
        ),
      );
    });
    if (text === undefined) return undefined;
    return {
      text,
      clear: (details) => {
        if (from !== book) return;
        if (cellsIn(area) > mostChanged) {
          say(t("dataGrid.tooMany", { count: mostChanged }));
          return;
        }
        const rows = copied.map((row) => loadedRow(state.blocks, row.id) ?? row);
        sayLeftOut(clearRows(rows, within, details), details);
      },
    };
  };

  const copy = () => cut()?.text;

  const paste = (text: string, details: ChangeDetails) => {
    const from = chosen();
    const { active } = state;
    if (!from || text === "" || !book.source.commit || refusesInNextRow()) return;
    const cells = textToCells(text);
    const area = pasteRange(from, cells);
    const bottom = Math.min(area.bottom, state.total! - 1);
    const right = Math.min(area.right, state.columns.length - 1);
    const shown = { ...area, bottom, right };
    const width = widthOf(cells);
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
      sayLeftOut(refused + beyond, details);
    };
    const refused = withRows(shown, mostChanged, "dataGrid.nothingChanged", (rows) =>
      changeRows(
        rows,
        columnsIn(shown),
        (column, row, at) => {
          const value = cells[at.row % cells.length]![at.column % width];
          return value === undefined ? undefined : readText(column, value, row.data);
        },
        details,
      ),
    );
    if (refused instanceof Promise) void refused.then(finish);
    else finish(refused);
  };

  const clear = (details: ChangeDetails): boolean => {
    if (state.range) {
      const area = chosen();
      if (!area) return false;
      const within = columnsIn(area);
      const refused = withRows(area, mostChanged, "dataGrid.nothingChanged", (rows) =>
        clearRows(rows, within, details),
      );
      if (refused instanceof Promise) void refused.then((count) => sayLeftOut(count, details));
      else sayLeftOut(refused, details);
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
    arrive();
    const same = anchor.row === end.row && anchor.key === end.key;
    update({ range: same ? null : { anchor, end } });
  };

  const extendTo = (end: GridCell): boolean => {
    const { active, range: from } = state;
    if (active.row === headerRow || end.row === headerRow || state.editor) return false;
    if (from?.end.row !== end.row || from.end.key !== end.key) select(from?.anchor ?? active, end);
    return true;
  };

  const refer = (
    surface: string,
    kind: "cells" | "rows",
  ): Reference | Promise<Reference | undefined> | undefined => {
    const area = chosen();
    if (!area) return undefined;
    const whole = { ...area, left: 0, right: state.columns.length - 1 };
    const isWhole = kind === "rows" || cellsIn(area) === cellsIn(whole);
    const within = columnsIn(area);
    return withRows(area, mostReferred, "dataGrid.notReferred", (rows) => {
      const cells = {
        rows: rows.map(({ id }) => id),
        columns: isWhole ? null : within.map(({ key }) => key),
      };
      return {
        ...targetOf(cells),
        surface,
        label: labelOfCells(cells, rows[0]!, state.columns, textOf, t),
        version: versionOfCells(cells, state.columns, rows)!,
      };
    });
  };

  const versionOf = (reference: Reference) => {
    const cells = referredCells(reference);
    if (!cells) return null;
    const rows = cells.rows.map((id) => loadedRow(state.blocks, id));
    return rows.every((row) => row !== undefined)
      ? versionOfCells(cells, state.columns, rows)
      : undefined;
  };

  const loadVersion = async (reference: Reference, signal: AbortSignal) => {
    const cells = referredCells(reference);
    if (!cells) return null;
    if (!book.source.get) return undefined;
    const rows = await book.source.get(cells.rows, signal);
    return versionOfCells(cells, state.columns, rows);
  };

  const loaded = (signal: AbortSignal) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const listener = () => {
      if (!state.loading) resolve();
    };
    const stop = () => reject(signal.reason as Error);
    signal.throwIfAborted();
    listeners.add(listener);
    signal.addEventListener("abort", stop, { once: true });
    listener();
    return promise.finally(() => {
      listeners.delete(listener);
      signal.removeEventListener("abort", stop);
    });
  };

  const placesOf = (ids: readonly string[], signal: AbortSignal) => {
    const places = ids.map((id): RowLocation => {
      const index = indexOfRow(state.blocks, id);
      return index === undefined ? null : { index };
    });
    return places.some((found) => found !== null) && !book.source.locate
      ? places
      : book.source.locate?.(ids, orderNow(), signal);
  };

  const isGroupClosed = (key: string) => state.collapsedGroups.includes(key);

  const clearReferred = () => update({ referred: null });

  const hideReferred = (hidden: ReferenceHidden, text: string) => {
    clearReferred();
    say(text);
    return hidden;
  };

  const openGroup = async (closedIn: readonly string[]) => {
    const next = closedIn.find(isGroupClosed);
    if (next === undefined) return false;
    toggleGroup({ key: next }, createChange("reference-reveal"));
    await new Promise((settled) => setTimeout(settled));
    return !isGroupClosed(next);
  };

  const reveal = async (
    reference: Reference,
    signal: AbortSignal,
    show: (cell: GridCell) => boolean,
  ): Promise<ReferenceHidden | undefined> => {
    const cells = referredCells(reference);
    if (!cells) return "unloaded";
    const { label } = reference;
    const key =
      state.columns.find((column) => cells.columns?.includes(column.key))?.key ??
      state.columns[0]?.key ??
      "";
    for (let tries = 0; tries < revealAttempts; tries += 1) {
      await loaded(signal);
      const places = await placesOf(cells.rows, signal);
      signal.throwIfAborted();
      if (!places) break;
      const first = places.reduce(
        (low, found) => (found && "index" in found ? Math.min(low, found.index) : low),
        Infinity,
      );
      if (first === Infinity) {
        const closed = places.find((found) => found !== null);
        if (!closed) return hideReferred("filter", t("dataGrid.referredFiltered", { label }));
        if (!("closedIn" in closed) || !(await openGroup(closed.closedIn)))
          return hideReferred("closed", t("dataGrid.referredClosed", { label }));
        continue;
      }
      const cell = { row: state.lines.lineOf(first), key };
      update({ referred: cells });
      signal.addEventListener("abort", clearReferred, { once: true });
      if (!show(cell)) return "busy";
      await loaded(signal);
      const row = rowOf(cell);
      if (!row || !cells.rows.includes(row.id)) {
        book.rows.renew();
        continue;
      }
      const shown = labelOfCells(cells, row, state.columns, textOf, t);
      const version = versionOf(reference);
      const isOutdated =
        reference.version !== undefined && version !== undefined && version !== reference.version;
      update({
        referred: cells,
        announcement: t(isOutdated ? "dataGrid.referredChanged" : "dataGrid.referred", {
          label: shown,
        }),
      });
      return undefined;
    }
    return hideReferred("unloaded", t("dataGrid.referredUnloaded", { label }));
  };

  const stagedPlaces = async (signal: AbortSignal) => {
    const ids = [...state.stagedCells.keys()].slice(0, mostReferred);
    const places = (await placesOf(ids, signal)) ?? [];
    signal.throwIfAborted();
    const cells = places.flatMap((found, at) => {
      const changed = state.stagedCells.get(ids[at]!);
      return found && "index" in found && changed
        ? state.columns.flatMap(({ key }, column) =>
            changed.has(key) ? [{ row: state.lines.lineOf(found.index), key, column }] : [],
          )
        : [];
    });
    return {
      cells: cells.toSorted((a, b) => a.row - b.row || a.column - b.column),
      closedIn: places.flatMap((found) => (found && "closedIn" in found ? found.closedIn : [])),
    };
  };

  const nextStaged = async (details: ChangeDetails, signal: AbortSignal): Promise<boolean> => {
    for (let tries = 0; tries < revealAttempts; tries += 1) {
      await loaded(signal);
      const { cells, closedIn } = await stagedPlaces(signal);
      const { row, key } = state.active;
      const from = state.columns.findIndex((column) => column.key === key);
      const after = cells.find(
        (cell) => cell.row > row || (cell.row === row && cell.column > from),
      );
      if (!after && tries < revealAttempts - 1 && (await openGroup(closedIn))) continue;
      const next = after ?? cells[0];
      if (!next) break;
      return activate({ row: next.row, key: next.key }, details);
    }
    if (state.stagedCells.size > 0) say(t("dataGrid.stagedHidden"));
    return false;
  };

  const saySelected = () => {
    const area = range();
    if (!area) return;
    const first = 1 + headerRows(state.columns);
    const announcement = t("dataGrid.selected", {
      first: columnTitle(state.columns[area.left]!),
      top: area.top + first,
      last: columnTitle(state.columns[area.right]!),
      bottom: area.bottom + first,
    });
    update({ announcement });
  };

  const setOrder = (order: Partial<GridOrder>) => {
    update(order);
    book.rows.setOrder(orderNow());
  };

  const toggleGroup = ({ key }: Pick<GridGroup, "key">, details: ChangeDetails) => {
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

  const branchAt = (cell: GridCell): Pick<GridGroup, "key"> | undefined => {
    const row = cell.key === state.columns[0]?.key ? rowOf(cell) : undefined;
    return row?.outline?.isOpen === undefined ? undefined : { key: row.id };
  };

  const pressOnGroup = (
    group: Pick<GridGroup, "key">,
    key: GridKey,
    make: ChangeMaker,
    rtl: boolean,
  ) => {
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
    update({ announcement: sortText(columnTitle(column), direction, t) });
    if (controlled.sorts === undefined) setOrder({ sorts });
    return true;
  };

  const sayAgain = (text: string) => (text === state.announcement ? `${text}\u00a0` : text);

  const sayColumn = (text: string, { reason }: ChangeDetails): Partial<GridState<T, C>> =>
    reason === "drag" ? {} : { announcement: sayAgain(text) };

  const moveColumn = (key: string, to: number, details: ChangeDetails): boolean => {
    const given = controlled.columns;
    const next = movedOrder(state.columns, orderOf(given, state.columnOrder), key, to);
    if (!next) return false;
    const { source, event, agentId } = details;
    const saving = createChange("cell-edit", { source, event, ...(agentId && { agentId }) });
    if (!saveEditor(saving)) return false;
    options.onColumnOrderChange?.(next, details);
    if (details.canceled) return false;
    const moved = arrangeColumns(given, next);
    const named = moved.map((column) => ({ ...column, header: columnTitle(column) }));
    update({
      ...sayColumn(columnMovedText(named, key, columnText), details),
      ...(controlled.columnOrder === undefined && {
        columnOrder: next,
        columns: moved,
        range: null,
      }),
    });
    return true;
  };

  const stepColumn = (key: string, by: number, details: ChangeDetails): boolean => {
    const at = state.columns.findIndex((column) => column.key === key);
    return moveColumn(key, at + by, details);
  };

  const resizeColumn = (
    key: string,
    width: number | null,
    details: ChangeDetails,
    { from, others = {} }: { from?: number; others?: ColumnWidths } = {},
  ): boolean => {
    const column = columnOf(key);
    if (!column || column.resizable === false) return false;
    const { columnWidths } = state;
    const before = from ?? widthOfColumn(column, columnWidths);
    const next = withWidth({ ...columnWidths, ...others }, column, width, before);
    if (next[key] === columnWidths[key]) return false;
    options.onColumnWidthsChange?.(next, details);
    if (details.canceled) return false;
    const named = { ...column, header: columnTitle(column) };
    const narrower = width !== null && width < before;
    update({
      ...sayColumn(columnResizedText(named, narrower, next[key] ?? null, columnText), details),
      ...(controlled.columnWidths === undefined && { columnWidths: next }),
    });
    return true;
  };

  const stepColumnWidth = (
    key: string,
    by: number,
    details: ChangeDetails,
    shown?: number,
  ): boolean => {
    const column = columnOf(key);
    if (!column) return false;
    const from = shown ?? widthOfColumn(column, state.columnWidths);
    return resizeColumn(key, from + by * widthStep, details, { from });
  };

  const columnMenu = (key: string, can: ColumnControls, rtl = false): ColumnMenu => ({
    key,
    choices: columnMenuChoices(columnActions(state.columns, key, state.columnWidths, can), rtl),
  });

  const cellAt = (to: GridPosition | undefined): GridCell | undefined =>
    to && { row: to.row, key: state.columns[to.column]?.key ?? "" };

  const gridSize = () => ({
    rows: state.lines.count,
    columns: state.columns.length,
    page: Math.max(1, Math.floor(place.size / place.rowSize) - 1 || 1),
  });

  const move = (key: string, { jump = false, rtl = false } = {}): GridCell | undefined =>
    cellAt(moveInGrid(position(state.active), { key, jump, rtl }, gridSize()));

  const labelOfGroup = ({ key, value }: GridGroup, column: C | undefined): string => {
    const given = value === undefined ? key : value;
    const text =
      column && !column.format
        ? createCellText(options.locale())(column, given, {} as T)
        : String(given ?? "");
    return text || t("dataGrid.groupEmpty");
  };

  const chosenRows = () => {
    const area = range();
    return area && state.lines.rowsIn(area.top, area.bottom);
  };

  const selectedRows = (): number | null => chosenRows()?.count || null;

  const exportRequest = (
    format: ExportFormat,
    rows: ExportRequest["rows"],
    name: string,
  ): ExportRequest => {
    const { sorts, filters, groupBy, blocks } = state;
    const { start, count } = (rows === "selected" && chosenRows()) || { start: 0, count: 0 };
    const isLoaded = count <= blocks.size * blockSize;
    const chosenIds = Array.from(
      { length: isLoaded ? count : 0 },
      (_, at) => rowAt(blocks, start + at)?.id,
    );
    return {
      format,
      rows,
      name,
      columns: state.columns.flatMap(({ key, exportValue }) => (exportValue === false ? [] : key)),
      sorts,
      filters,
      groupBy,
      selection: chosenIds.every((id) => id !== undefined) ? chosenIds : [],
    };
  };

  const countAll = ({ filters, groupBy }: ExportRequest): number | null => {
    const { order, total, lines, collapsedGroups } = state;
    if (order.filters !== filters || order.groupBy !== groupBy) return null;
    if (!order.collapsedGroups?.length) return total;
    if (!groupBy) return null;
    let rows = 0;
    for (let line = 0; line < lines.count;) {
      const group = lines.groupAt(line);
      if (!group || group.count === null) return null;
      rows += group.count;
      line += 1 + (collapsedGroups.includes(group.key) ? 0 : group.count);
    }
    return rows;
  };

  const exportTable = (request: ExportRequest): ExportTable => {
    const { drafts, blocks, lines, order, columnWidths } = state;
    const from = book;
    const area = request.rows === "selected" ? (chosenRows() ?? { start: 0, count: 0 }) : null;
    const { sorts, filters, groupBy } = request;
    const wanted = new Set(request.columns);
    const shown = request.columns.flatMap((key) => (wanted.delete(key) && columnOf(key)) || []);
    const grouped = columnOf(groupBy ?? "");
    const computed = new Set(state.columns.flatMap(({ key, value }) => (value ? key : [])));
    const table: ExportTable = {
      name: request.name,
      columns: shown.map((column) => ({
        key: column.key,
        header: columnTitle(column),
        align: columnAlign(column),
        ...(columnType(column) === "date" && { type: "date" }),
        ...((column.width ?? columnWidths[column.key]) !== undefined && {
          width: widthOfColumn(column, columnWidths),
        }),
      })),
      total: area ? area.count : countAll(request),
      pages: async function* (signal) {
        const { readExport } = await import("./export.ts");
        yield* readExport<T>(
          {
            source: from.source,
            order: area ? order : { sorts, filters, groupBy, collapsedGroups: [] },
            columns: shown,
            computed,
            drafts,
            chosen: area && { ...area, blocks, lines },
            groupLabel: (group) => labelOfGroup(group, grouped),
            onTotal: (total) => {
              table.total = total;
            },
            onOutdated: from.rows.renew,
          },
          signal,
        );
      },
    };
    return table;
  };

  const pressForRange = (
    key: GridKey,
    make: ChangeMaker,
    rtl: boolean,
  ): "done" | "held" | undefined => {
    const jump = key.ctrlKey || key.metaKey;
    const letter = letterOf(key);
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
    if (isComposingKey(key)) return undefined;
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

  const forget = () => {
    if (state.referred) update({ referred: null });
  };

  const press = (
    key: GridKey,
    make: ChangeMaker,
    rtl = false,
  ): "done" | "held" | "typing" | undefined => {
    forget();
    if (state.editor) return pressInEditor(key, make);
    const { active } = state;
    const writes = replaces(key) || key.key === "Delete" || key.key === "Backspace";
    if (writes && refusesInNextRow()) return "done";
    if (state.notice !== "") update({ notice: "" });
    const ranged = pressForRange(key, make, rtl);
    if (ranged) return ranged;
    const group = state.lines.groupAt(active.row) ?? branchAt(active);
    const isPlain = !key.altKey && !key.shiftKey && !key.ctrlKey && !key.metaKey;
    const toggled = group && isPlain ? pressOnGroup(group, key, make, rtl) : undefined;
    if (toggled) return toggled;
    if (replaces(key)) return open(true) ? "typing" : undefined;
    if (key.altKey || key.shiftKey) return undefined;
    const jump = key.ctrlKey || key.metaKey;
    const to = move(key.key, { jump, rtl });
    if (to) {
      goTo(to);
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
    const proposed = row && state.stagedCells.get(row.id)?.get(active.key);
    const status = row && cellStatus(state.drafts.get(row.id), active.key, proposed);
    if (!row || status === undefined || status === "saving") return null;
    if (status === "staged")
      return { ...active, status, message: stagedText(active.key, row, proposed!) };
    const draft = draftAt(state.drafts, { rowId: row.id, key: active.key })!;
    return { ...active, status, message: problemOf(active.key, row, draft) };
  };

  const settleChange = (kind: "keep" | "undo") => {
    const row = rowOf(state.active);
    const proposed = row && state.stagedCells.get(row.id)?.get(state.active.key);
    if (proposed) void settle(kind, [proposed.id]);
  };

  const settleChanges = (kind: "keep" | "undo") => {
    const ids = [...state.stagedCells.values()].flatMap((row) =>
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
        saveEditor(createChange("cell-edit"));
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
      const columnOrder =
        next.columnOrder && !sameKeys(next.columnOrder, state.columnOrder)
          ? next.columnOrder
          : state.columnOrder;
      const columnWidths =
        next.columnWidths && !sameWidths(next.columnWidths, state.columnWidths)
          ? next.columnWidths
          : state.columnWidths;
      const arranged = arrangeColumns(next.columns, columnOrder);
      const isArranged =
        arranged.length === state.columns.length &&
        arranged.every((column, at) => column === state.columns[at]);
      const nextColumns = isArranged ? state.columns : arranged;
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
        columnOrder,
        columnWidths,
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
    measure: ({ top, ...next }: Partial<typeof place> & { top?: number }) => {
      const { rowSize } = place;
      const row = scroll.top() / rowSize;
      place = { ...place, ...next };
      scroll.resize({ rows: state.lines.count, rowSize: place.rowSize, view: place.size });
      if (rowSize > 0 && rowSize !== place.rowSize) scroll.moveTo(row * place.rowSize);
      if (top !== undefined) scroll.scrolledTo(top);
      const span = spanFor(state.total === null ? null : state.lines.count);
      const shownRows = scroll.shownRows();
      if (span === state.span && shownRows === state.shownRows) return;
      update({ span, shownRows });
      book.rows.setSpan(rowsShown());
    },
    topFor: (row: number): number => {
      const { size, rowSize } = place;
      const top = scroll.top();
      if (row === headerRow) return scroll.shownTop();
      return scroll.aimAt(Math.max(Math.min(top, row * rowSize), (row + 1) * rowSize - size));
    },
    top: scroll.shownTop,
    activate,
    arrive,
    extendTo,
    collapse: () => {
      if (state.range) update({ range: null });
    },
    range,
    copy,
    cut,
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
    moveColumn,
    stepColumn,
    resizeColumn,
    stepColumnWidth,
    columnMenu,
    dragColumn: (columnDrag: ColumnDrag | null) => {
      if (columnDrag !== state.columnDrag) update({ columnDrag });
    },
    toggleGroup,
    branchAt,
    refer,
    announceReference: ({ label }: Reference) =>
      update({ announcement: t("dataGrid.referMade", { label }) }),
    versionOf,
    loadVersion,
    reveal,
    forget,
    groupLabel: (group: GridGroup): string => labelOfGroup(group, columnOf(state.groupBy ?? "")),
    selectedRows,
    exportRequest,
    exportTable,
    announce: (text: string) => update({ announcement: sayAgain(text) }),
    problem,
    keepChange: () => settleChange("keep"),
    undoChange: () => settleChange("undo"),
    nextStaged,
    keepChanges: () => settleChanges("keep"),
    undoChanges: () => settleChanges("undo"),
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
