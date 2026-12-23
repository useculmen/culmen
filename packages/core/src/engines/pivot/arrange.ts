import type { DataTableSort } from "../../data-table.ts";
import { filterFieldOptions } from "../../filter.ts";
import type { pivotTableMessages } from "../../messages/pivot-table.ts";
import type { TranslateGroup } from "../../translate.ts";
import { createCellText } from "../grid/columns.ts";
import type { GridColumn } from "../grid/view.ts";
import type { PivotField } from "./layout.ts";
import { sortInSteps } from "./order.ts";
import type { PivotCell, PivotLayout, PivotMeasure, PivotValue } from "./source.ts";

export type PivotTranslate = TranslateGroup<typeof pivotTableMessages>;

export const groupColumn = "group";

export const mostPivotColumns = 200;

export interface PivotGroup {
  path: readonly PivotValue[];
  groups: readonly PivotGroup[];
  cells: ReadonlyMap<string, readonly (number | null)[]>;
}

export interface PivotLine {
  group: PivotGroup;
  label: string;
}

export interface PivotTable {
  columns: readonly GridColumn<PivotLine>[];
  rows: PivotGroup;
  leftOut: number;
  labelOf: (group: PivotGroup) => string;
}

export interface PivotOrder {
  layout: PivotLayout;
  fields: readonly PivotField[];
  sort: DataTableSort | null;
  locale: string | undefined;
}

interface Branch extends PivotGroup {
  groups: readonly Branch[];
  known: Map<PivotValue, Branch>;
  cells: Map<string, readonly (number | null)[]>;
}

const cellsInStep = 200;

const pathKey = (path: readonly PivotValue[]) => JSON.stringify(path);

export const pivotColumnKey = (column: readonly PivotValue[], { key, summary }: PivotMeasure) =>
  JSON.stringify([column, key, summary]);

const newBranch = (path: readonly PivotValue[]): Branch => ({
  path,
  groups: [],
  known: new Map(),
  cells: new Map(),
});

const enter = (root: Branch, path: readonly PivotValue[]): Branch => {
  let into = root;
  for (const [depth, value] of path.entries()) {
    const next = into.known.get(value) ?? newBranch(path.slice(0, depth + 1));
    into.known.set(value, next);
    into = next;
  }
  return into;
};

const fieldOf = (fields: readonly PivotField[], key: string): PivotField =>
  fields.find((field) => field.key === key) ?? { key, label: key };

const createGroupText = (
  fields: readonly PivotField[],
  locale: string | undefined,
  t: PivotTranslate,
) => {
  const text = createCellText(locale);
  const columns = new Map<string, GridColumn<object>>();
  return (key: string, value: PivotValue): string => {
    const { label, format, ...field } = fieldOf(fields, key);
    if (value === null) return t("pivotTable.missing");
    if (format) return format(value);
    const column = columns.get(key) ?? { ...field, header: label };
    columns.set(key, column);
    return text(column, value, {});
  };
};

const compareLast = (a: unknown, b: unknown) => Number(a === null) - Number(b === null);

const createValueOrder = (field: PivotField, locale: string | undefined) => {
  const places = new Map(filterFieldOptions(field).map(({ value }, at) => [value, at]));
  const texts = new Intl.Collator(locale, { numeric: true });
  return (a: PivotValue, b: PivotValue): number => {
    const [left, right] = [places.get(String(a)), places.get(String(b))];
    if (left !== undefined && right !== undefined) return left - right;
    if (left !== undefined || right !== undefined) return left === undefined ? 1 : -1;
    return typeof a === "number" && typeof b === "number"
      ? a - b
      : texts.compare(String(a), String(b));
  };
};

const last = (group: PivotGroup) => group.path.at(-1) ?? null;

function* sortBranches(
  root: Branch,
  orderAt: (depth: number) => (a: Branch, b: Branch) => number,
): Generator<void> {
  let level = [root];
  for (let depth = 0; level.length > 0; depth += 1) {
    const order = orderAt(depth);
    const next: Branch[] = [];
    for (const branch of level) {
      branch.groups = yield* sortInSteps([...branch.known.values()], order);
      for (const group of branch.groups) if (group.known.size > 0) next.push(group);
      yield;
    }
    level = next;
  }
}

const columnPaths = (root: PivotGroup, depth: number): (readonly PivotValue[])[] => {
  const inside = root.groups.flatMap((group) => columnPaths(group, depth));
  const isTotal = root.path.length < depth;
  return isTotal && root.path.length > 0 && root.groups.length < 2
    ? inside
    : [...inside, root.path];
};

export function* arrangePivot(
  cells: readonly PivotCell[],
  { layout, fields, sort, locale }: PivotOrder,
  t: PivotTranslate,
): Generator<void, PivotTable> {
  const rows = newBranch([]);
  const columnRoot = newBranch([]);
  for (const [at, { row, column, values }] of cells.entries()) {
    if (at % cellsInStep === 0) yield;
    enter(rows, row).cells.set(pathKey(column), values);
    enter(columnRoot, column);
  }

  const { measures } = layout;
  const groupText = createGroupText(fields, locale, t);
  const orderFor = (keys: readonly string[]) => (depth: number) => {
    const compare = createValueOrder(fieldOf(fields, keys[depth] ?? ""), locale);
    return (a: Branch, b: Branch) => compareLast(last(a), last(b)) || compare(last(a), last(b));
  };
  yield* sortBranches(columnRoot, orderFor(layout.columns));

  const paths = measures.length === 0 ? [] : columnPaths(columnRoot, layout.columns.length);
  const most = Math.max(1, Math.floor(mostPivotColumns / Math.max(1, measures.length)));
  const shown = paths.length > most ? [...paths.slice(0, most - 1), paths.at(-1)!] : paths;
  const measureColumns = shown.flatMap((path) => {
    const place = pathKey(path);
    const labels = path.map((value, depth) => groupText(layout.columns[depth]!, value));
    if (path.length < layout.columns.length) labels.push(t("pivotTable.total"));
    return measures.map((measure, index) => {
      const field = fieldOf(fields, measure.key);
      const names =
        measures.length > 1 || labels.length === 0
          ? [...labels, t(`pivotTable.${measure.summary}`, { field: field.label })]
          : labels;
      return {
        path,
        place,
        index,
        column: {
          key: pivotColumnKey(path, measure),
          header: names.at(-1)!,
          bands: names.slice(0, -1),
          type: "number",
          minWidth: measures.length > 1 ? 10 : 8,
          sortable: true,
          value: ({ group }) => group.cells.get(place)?.[index] ?? null,
          ...(field.format &&
            measure.summary !== "count" && {
              format: (value: unknown) => (value === null ? "" : field.format!(value)),
            }),
        } satisfies GridColumn<PivotLine>,
      };
    });
  });

  const sorted = measureColumns.find(({ column }) => column.key === sort?.key);
  const turn = sort?.direction === "descending" ? -1 : 1;
  const byLabel = orderFor(layout.rows);
  yield* sortBranches(rows, (depth) => {
    const labels = byLabel(depth);
    if (!sorted)
      return (a, b) =>
        compareLast(last(a), last(b)) || (sort?.key === groupColumn ? turn : 1) * labels(a, b);
    const valueOf = (group: Branch) => group.cells.get(sorted.place)?.[sorted.index] ?? null;
    return (a, b) => {
      const [left, right] = [valueOf(a), valueOf(b)];
      return compareLast(left, right) || turn * (left! - right!) || labels(a, b);
    };
  });

  if (layout.rows.length > 0 && rows.groups.length === 0) rows.cells.clear();

  return {
    rows,
    labelOf: ({ path }) =>
      path.length === 0
        ? t("pivotTable.total")
        : groupText(layout.rows[path.length - 1]!, path.at(-1)!),
    leftOut: (paths.length - shown.length) * measures.length,
    columns: [
      {
        key: groupColumn,
        header:
          layout.rows.map((key) => fieldOf(fields, key).label).join(" / ") || t("pivotTable.group"),
        width: 12,
        pin: "start",
        sortable: layout.rows.length > 0,
        value: ({ label }) => label,
      },
      ...measureColumns.map(({ column }) => column),
    ],
  };
}

export const groupId = ({ path }: PivotGroup) => pathKey(path);

export const linesOf = (rows: PivotGroup, collapsedGroups: readonly string[]): PivotGroup[] => {
  const collapsed = new Set(collapsedGroups);
  const lines: PivotGroup[] = [];
  const add = (group: PivotGroup) => {
    lines.push(group);
    if (group.groups.length > 0 && !collapsed.has(groupId(group))) group.groups.forEach(add);
  };
  rows.groups.forEach(add);
  if (rows.cells.size > 0) lines.push(rows);
  return lines;
};

export const openGroups = (rows: PivotGroup): string[] =>
  rows.groups.flatMap((group) =>
    group.groups.length > 0 ? [groupId(group), ...openGroups(group)] : [],
  );
