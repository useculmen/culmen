export type ColumnWidths = Readonly<Record<string, number>>;

export interface ArrangedColumn {
  key: string;
  pin?: "start" | "end";
  bands?: readonly string[];
  width?: number;
  minWidth?: number;
  resizable?: boolean;
  movable?: boolean;
}

export interface ColumnRun {
  first: number;
  last: number;
}

export const narrowestColumn = 4;
export const widestColumn = 60;
export const widthStep = 2;

export const orderColumns = <C extends { key: string }>(
  columns: readonly C[],
  order: readonly string[] = [],
): C[] => {
  if (order.length === 0) return [...columns];
  const places = new Map(order.map((key, place) => [key, place]));
  const placeOf = ({ key }: C) => places.get(key) ?? order.length;
  return columns.toSorted((a, b) => placeOf(a) - placeOf(b));
};

export const orderOf = (columns: readonly { key: string }[], order?: readonly string[]): string[] =>
  orderColumns(columns, order).map(({ key }) => key);

export const foldColumns = <C extends { essential?: boolean }>(
  shown: readonly C[],
): { kept: C[]; folded: C[] } => {
  const isKept = ({ essential }: C, place: number) => place === 0 || essential === true;
  return {
    kept: shown.filter(isKept),
    folded: shown.filter((column, place) => !isKept(column, place)),
  };
};

const isSameRun = (a: ArrangedColumn, b: ArrangedColumn) =>
  a.pin === b.pin &&
  (a.bands ?? []).length === (b.bands ?? []).length &&
  (a.bands ?? []).every((band, level) => band === b.bands?.[level]);

export const columnRun = (shown: readonly ArrangedColumn[], key: string): ColumnRun | undefined => {
  const at = shown.findIndex((column) => column.key === key);
  const column = shown[at];
  if (!column || column.movable === false) return undefined;
  const joins = (index: number) => {
    const other = shown[index];
    return other !== undefined && other.movable !== false && isSameRun(column, other);
  };
  let first = at;
  let last = at;
  while (joins(first - 1)) first -= 1;
  while (joins(last + 1)) last += 1;
  return { first, last };
};

export const moveColumn = (
  shown: readonly ArrangedColumn[],
  order: readonly string[],
  key: string,
  to: number,
): string[] | undefined => {
  const run = columnRun(shown, key);
  if (!run || to < run.first || to > run.last) return undefined;
  const keys = shown.slice(run.first, run.last + 1).map((column) => column.key);
  const from = keys.indexOf(key);
  if (from === to - run.first) return undefined;
  const moved = keys.toSpliced(from, 1).toSpliced(to - run.first, 0, key);
  const members = new Set(keys);
  return order.map((entry) => (members.has(entry) ? moved.shift()! : entry));
};

export const keepsColumn = (
  shown: readonly (ArrangedColumn & { essential?: boolean })[],
  order: readonly string[],
  key: string,
) => foldColumns(orderColumns(shown, order)).kept.some((column) => column.key === key);

export const stepColumn = (
  shown: readonly (ArrangedColumn & { essential?: boolean })[],
  order: readonly string[],
  key: string,
  step: number,
  folds = false,
): string[] | undefined => {
  const at = shown.findIndex((column) => column.key === key);
  if (!folds) return moveColumn(shown, order, key, at + step);
  const keptIn = (next: readonly string[]) =>
    orderOf(foldColumns(orderColumns(shown, next)).kept).join("\n");
  const before = keptIn(order);
  for (let to = at + step; ; to += step) {
    const next = moveColumn(shown, order, key, to);
    if (!next) return undefined;
    if (keepsColumn(shown, next, key) && keptIn(next) !== before) return next;
  }
};

const lowestWidth = ({ width, minWidth }: ArrangedColumn) =>
  minWidth ?? Math.min(narrowestColumn, width ?? narrowestColumn);

const highestWidth = (column: ArrangedColumn) =>
  Math.max(widestColumn, column.width ?? 0, lowestWidth(column));

export const fitWidth = (column: ArrangedColumn, width: number, shown = 0): number => {
  const highest = Math.max(highestWidth(column), shown);
  return Math.max(lowestWidth(column), Math.min(Math.round(width * 4) / 4, highest));
};

export const shownWidth = (column: ArrangedColumn, widths: ColumnWidths): number | undefined => {
  const width = widths[column.key] ?? column.width;
  return width === undefined ? undefined : Math.max(width, lowestWidth(column));
};

export const withWidth = (
  widths: ColumnWidths,
  column: ArrangedColumn,
  width: number | null,
  shown?: number,
): Record<string, number> => {
  const { [column.key]: _, ...others } = widths;
  return width === null ? others : { ...others, [column.key]: fitWidth(column, width, shown) };
};

export type ColumnAction = "move-before" | "move-after" | "narrower" | "wider" | "reset-width";

export interface ColumnChoice {
  id: ColumnAction;
  disabled: boolean;
}

export const columnActions = (
  shown: readonly ArrangedColumn[],
  key: string,
  widths: ColumnWidths,
  can: { move: boolean; resize: boolean; folds?: boolean },
): ColumnChoice[] => {
  const at = shown.findIndex((column) => column.key === key);
  const column = shown[at];
  if (!column) return [];
  const run = can.move ? columnRun(shown, key) : undefined;
  const width = widths[key] ?? column.width;
  const isStuck = (step: number) => !stepColumn(shown, orderOf(shown), key, step, can.folds);
  const moves = run
    ? [
        { id: "move-before" as const, disabled: isStuck(-1) },
        { id: "move-after" as const, disabled: isStuck(1) },
      ]
    : [];
  return [
    ...(can.folds && moves.every(({ disabled }) => disabled) ? [] : moves),
    ...(can.resize && column.resizable !== false
      ? [
          {
            id: "narrower" as const,
            disabled: width !== undefined && width <= lowestWidth(column),
          },
          { id: "wider" as const, disabled: width !== undefined && width >= highestWidth(column) },
          { id: "reset-width" as const, disabled: widths[key] === undefined },
        ]
      : []),
  ];
};
