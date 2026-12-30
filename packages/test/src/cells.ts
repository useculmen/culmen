import { userEvent } from "vitest/browser";
import { describe, findRow, findRole, shown, type Words } from "./find.ts";
import { focused, reach, writeOver } from "./hands.ts";
import type { Retry } from "./retry.ts";

export interface CellEdit {
  row: Words;
  column: string;
  value: string;
}

const grids = '[role="grid"], [role="treegrid"]';

const gridIn = (within: HTMLElement) => {
  const [grid, other] = within.matches(grids)
    ? [within]
    : within.querySelectorAll<HTMLElement>(grids);
  if (!grid) throw new Error(`${describe(within)} has no grid that can be edited.`);
  if (other) throw new Error("There are several grids here. Say which with in().");
  return grid;
};

const isLoading = (grid: HTMLElement) => grid.querySelector("[data-loading]") !== null;

const goToRow = async (grid: HTMLElement, row: Words, retry: Retry) => {
  const find = () => findRow(grid, row);
  const settled = () =>
    retry(() => {
      if (isLoading(grid)) throw new Error("The rows are still loading.");
    });
  const isHere = () => {
    try {
      return find() !== undefined;
    } catch {
      return false;
    }
  };
  await settled();
  if (isHere() || Number(grid.ariaRowCount) <= grid.querySelectorAll('[role="row"]').length)
    return retry(find);
  await reach(grid.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]') ?? grid);
  await userEvent.keyboard("{Control>}{Home}{/Control}");
  for (let last: string | null = null; !isHere();) {
    const at = focused().closest('[role="row"]')?.ariaRowIndex ?? null;
    if (at === last) break;
    last = at;
    await userEvent.keyboard("{PageDown}");
    await new Promise(requestAnimationFrame);
    await settled();
  }
  return find();
};

export const editCell = async (
  within: HTMLElement,
  { row, column, value }: CellEdit,
  retry: Retry,
): Promise<void> => {
  const grid = await retry(() => gridIn(within));
  await goToRow(grid, row, retry);
  const cell = await retry(async () => {
    const { ariaColIndex } = findRole(grid, "columnheader", column);
    const found = findRow(grid, row).querySelector<HTMLElement>(
      `[aria-colindex="${ariaColIndex}"]`,
    )!;
    await reach(found);
    return found;
  });
  const name = describe(cell);
  await userEvent.keyboard("{F2}");
  const editor = await retry(() => {
    const found = focused();
    if (found.matches("input, select, textarea")) return found;
    throw new Error(`${name} cannot be edited.`);
  });
  if (editor.matches('[type="date"]')) await userEvent.fill(editor, value);
  else if (editor instanceof HTMLSelectElement) await userEvent.selectOptions(editor, value);
  else await writeOver(value);
  await userEvent.keyboard("{Enter}");
  await retry(() => {
    if (!editor.isConnected) return;
    throw new Error(
      editor.ariaInvalid === "true"
        ? `The cell does not take ${shown(value)}.`
        : "Enter did not close the editor.",
    );
  });
};
