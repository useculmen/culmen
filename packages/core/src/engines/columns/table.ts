import { tabbable } from "../../tabbable.ts";
import { shownWidth, type ArrangedColumn, type ColumnWidths } from "./arrange.ts";

const plainWidth = 8;
const leadingWidth = "(1.5rem + var(--culmen-table-cell-padding-inline))";

export const tableLayout = (
  shown: readonly ArrangedColumn[],
  widths: ColumnWidths,
  leading: number,
) => {
  const given = shown.map((column) => shownWidth(column, widths));
  const share = Math.max(
    ...shown.map(({ minWidth }, index) =>
      given[index] === undefined ? (minWidth ?? plainWidth) : 0,
    ),
  );
  const sum = given.reduce<number>((total, width) => total + (width ?? share), 0);
  const all = `calc(${sum}rem + ${leading} * ${leadingWidth})`;
  return {
    table: given.includes(undefined) ? `max(100%, ${all})` : all,
    columns: [
      ...Array.from({ length: leading }, () => `calc${leadingWidth}`),
      ...given.map((width) => (width === undefined ? undefined : `${width}rem`)),
    ],
  };
};

export const headersAt = (header: HTMLElement, leading: number) =>
  [...header.parentElement!.children].slice(leading) as HTMLElement[];

export const pressesHeader = (header: HTMLElement, { button, pointerType, target }: PointerEvent) =>
  button === 0 &&
  pointerType !== "touch" &&
  (target === header ||
    (target as Element).closest(".culmen-data-table__sort, .culmen-data-table__label") !== null);

const nameOf = (header: Element) => header.ariaLabel ?? header.textContent;

const fieldsOf = (row: Element | null | undefined) =>
  row?.matches(".culmen-data-table__folded")
    ? [...row.querySelector(".culmen-data-table__fields")!.children]
    : [];

const isLeading = (header: Element) =>
  header.matches(".culmen-data-table__expand-column, :has(> .culmen-data-table__select)");

const sortField = ".culmen-data-table__sort-by select";
const sortButton = ".culmen-data-table__sort";
const optionsButton = ".culmen-data-table__column-options";

export function keepColumnFocus(root: HTMLElement): () => void {
  const active = root.ownerDocument.activeElement;
  const table = root.querySelector<HTMLTableElement>(".culmen-data-table__table");
  if (!(active instanceof HTMLElement) || !table || !root.contains(active)) return () => {};
  const row = [...table.rows].find((candidate) => candidate.contains(active));
  const headers = () => [...table.tHead!.rows[0]!.cells];
  const cell = [...(row?.cells ?? [])].find((candidate) => candidate.contains(active));
  const field = fieldsOf(row).find((candidate) => candidate.contains(active));
  const header = cell && headers()[cell.cellIndex];
  const name = field ? field.firstElementChild!.textContent : header && nameOf(header);
  const record = field ? row!.previousElementSibling : row;
  const place = Math.max(tabbable((field ?? cell ?? root) as HTMLElement).indexOf(active), 0);
  const isHeader = row?.parentElement === table.tHead;
  const isSort = active.matches(`${sortButton}, ${sortField}`);

  const inRecord = () => {
    const at = headers().findIndex((entry) => !isLeading(entry) && nameOf(entry) === name);
    const target =
      (record as HTMLTableRowElement).cells[at] ??
      fieldsOf(record!.nextElementSibling).find(
        (entry) => entry.firstElementChild!.textContent === name,
      );
    return target && tabbable(target as HTMLElement)[place];
  };
  const inHeader = () => {
    const own = headers().find((entry) => !isLeading(entry) && nameOf(entry) === name);
    const wanted = isSort ? sortButton : optionsButton;
    return own?.querySelector(wanted) ?? (isSort ? null : table.querySelector(wanted));
  };

  return () => {
    const now = root.ownerDocument.activeElement;
    if (now !== null && now !== root.ownerDocument.body) return;
    const target =
      (active.isConnected ? active : null) ??
      (isHeader ? inHeader() : record && !isSort ? inRecord() : null) ??
      root.querySelector(sortField) ??
      table.querySelector(`[aria-sort$="scending"] > ${sortButton}`) ??
      table.querySelector(sortButton) ??
      root.querySelector(".culmen-data-table__scroll");
    (target as HTMLElement | null)?.focus();
  };
}
