export interface GridPosition {
  row: number;
  column: number;
}

export const headerRow = -1;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

export const moveInGrid = (
  { row, column }: GridPosition,
  { key, jump, rtl }: { key: string; jump: boolean; rtl: boolean },
  { rows, columns, page }: { rows: number; columns: number; page: number },
): GridPosition | undefined => {
  const to = (nextRow: number, nextColumn: number) => ({
    row: clamp(nextRow, headerRow, rows - 1),
    column: clamp(nextColumn, 0, columns - 1),
  });
  if (key === "Home") return jump ? to(0, 0) : to(row, 0);
  if (key === "End") return jump ? to(rows - 1, columns - 1) : to(row, columns - 1);
  if (jump) return undefined;
  if (key === "ArrowUp") return to(row - 1, column);
  if (key === "ArrowDown") return to(row + 1, column);
  if (key === "ArrowLeft") return to(row, column + (rtl ? 1 : -1));
  if (key === "ArrowRight") return to(row, column + (rtl ? -1 : 1));
  if (key === "PageUp") return to(row === headerRow ? row : Math.max(0, row - page), column);
  if (key === "PageDown") return to(row + page, column);
  return undefined;
};
