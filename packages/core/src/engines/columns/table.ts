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
