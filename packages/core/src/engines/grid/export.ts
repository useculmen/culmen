import type { ExportRow, ExportValue } from "../export/index.ts";
import { exportValueOf } from "../export/values.ts";
import { rowAt, type GridBlocks } from "./blocks.ts";
import { cellValue } from "./columns.ts";
import type { CellDraft, GridDrafts } from "./drafts.ts";
import { groupLines, plainLines, type GridLines } from "./lines.ts";
import { loadedRows } from "./range.ts";
import type { GridGroup, GridOrder, GridPage, GridRow, RowSource } from "./source.ts";
import type { GridColumn } from "./view.ts";

export interface GridExport<T extends object> {
  source: RowSource<T>;
  order: GridOrder;
  columns: readonly GridColumn<T>[];
  computed: ReadonlySet<string>;
  drafts: GridDrafts;
  chosen: { start: number; count: number; blocks: GridBlocks<T>; lines: GridLines } | null;
  groupLabel: (group: GridGroup) => string;
  onTotal: (total: number) => void;
  onOutdated: () => void;
}

const pageSize = 1000;

const formatted = <T extends object>(column: GridColumn<T>, value: unknown, row: T) =>
  typeof value === "object" && value && !(value instanceof Date) && column.format
    ? column.format(value, row)
    : value;

const readerOf = <T extends object>(
  { id, data }: GridRow<T>,
  { drafts, computed }: Pick<GridExport<T>, "drafts" | "computed">,
): ((column: GridColumn<T>) => ExportValue) => {
  const drafted: ReadonlyMap<string, CellDraft> = drafts.get(id) ?? new Map();
  const laid = [...drafted].flatMap(([key, { value }]) =>
    computed.has(key) ? [] : [[key, value]],
  );
  const row: T = laid.length > 0 ? { ...data, ...Object.fromEntries(laid) } : data;
  return (column) => {
    const draft = column.value && drafted.get(column.key);
    if (!draft) return exportValueOf(column, formatted(column, cellValue(column, row), row), row);
    const { exportValue: _, ...shown } = column;
    return exportValueOf(shown, formatted(column, draft.value, row), row);
  };
};

const groupOf = (lines: GridLines, index: number) => {
  const line = lines.lineOf(index);
  const place = lines.placeOf(line);
  return place && lines.groupAt(line - place.offset);
};

export async function* readExport<T extends object>(
  {
    source,
    order,
    columns,
    computed,
    drafts,
    chosen,
    groupLabel,
    onTotal,
    onOutdated,
  }: GridExport<T>,
  signal: AbortSignal,
): AsyncGenerator<readonly ExportRow[]> {
  const { groupBy, collapsedGroups = [] } = order;
  const written = new Set<string>();
  const headed = new Set<string>();

  const write = (rows: readonly GridRow<T>[], first: number, lines: GridLines) =>
    rows.flatMap((found, at): ExportRow[] => {
      if (written.has(found.id)) return [];
      written.add(found.id);
      const { level, isTotal } = found.outline ?? {};
      const row: ExportRow = {
        cells: columns.map(readerOf(found, { drafts, computed })),
        ...(level !== undefined && { level }),
        ...(isTotal && { kind: "total" }),
      };
      const group = groupOf(lines, first + at);
      if (!group || headed.has(group.key)) return [row];
      headed.add(group.key);
      return [{ cells: [groupLabel(group)], kind: "group" }, row];
    });

  if (chosen && chosen.count > 0) {
    const { start, count, blocks, lines } = chosen;
    const loaded = loadedRows(blocks, { top: start, bottom: start + count - 1, left: 0, right: 0 });
    if (loaded) {
      yield write(loaded, start, lines);
      return;
    }
  }

  const start = chosen?.start ?? 0;
  let end = chosen ? start + chosen.count : Infinity;
  let offset = start;
  while (offset < end) {
    signal.throwIfAborted();
    const limit = Math.min(pageSize, end - offset);
    const page: GridPage<T> = await source.query({ ...order, offset, limit }, signal);
    signal.throwIfAborted();
    const rows = page.rows.slice(0, limit);
    if (!chosen) {
      end = page.total;
      onTotal(page.total);
    }
    if (rows.length === 0) {
      if (offset < end) throw new Error("The source gave fewer rows than its total.");
      return;
    }
    const isMoved = (id: string, at: number) => {
      const shown = chosen && rowAt(chosen.blocks, offset + at);
      return shown && shown.id !== id;
    };
    if (rows.some(({ id }, at) => isMoved(id, at))) {
      onOutdated();
      throw new Error("The selected rows changed.");
    }
    const lines =
      groupBy && page.groups ? groupLines(page.groups, collapsedGroups) : plainLines(page.total);
    yield write(rows, offset, lines);
    offset += rows.length;
  }
}
