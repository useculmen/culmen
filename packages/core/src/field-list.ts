import { tabbable } from "./tabbable.ts";

export interface RowRequest {
  readonly does: "add" | "remove" | "move";
  readonly id?: string;
  readonly label?: string;
  readonly before: readonly string[];
  readonly from: Element | null;
}

export interface RowResult {
  readonly does: RowRequest["does"];
  readonly at: number;
  readonly label: string | undefined;
}

export const rowResult = (
  { does, id, label, before }: RowRequest,
  rows: readonly string[],
): RowResult | undefined => {
  if (does === "add") {
    const at = rows.findIndex((row) => !before.includes(row));
    return at < 0 ? undefined : { does, at, label };
  }
  const now = rows.indexOf(id!);
  const last = before.indexOf(id!);
  if (does === "move") return now < 0 || now === last ? undefined : { does, at: now, label };
  if (now >= 0) return undefined;
  const isHere = (row: string) => rows.includes(row);
  const near = before.slice(last + 1).find(isHere) ?? before.slice(0, last).findLast(isHere);
  return { does, at: near === undefined ? -1 : rows.indexOf(near), label };
};

const withoutArrows = 'input[type="checkbox"], button:not([role], [aria-haspopup]), a[href]';

export const rowStep = (
  event: Pick<
    KeyboardEvent,
    "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "defaultPrevented" | "target"
  >,
): -1 | 1 | undefined => {
  if (event.defaultPrevented || !event.altKey) return undefined;
  if (event.ctrlKey || event.metaKey || event.shiftKey) return undefined;
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return undefined;
  const control = event.target as Element;
  if (!control.matches(`.culmen-field-list__menu, ${withoutArrows}`)) return undefined;
  if (control.closest("fieldset:disabled")) return undefined;
  return event.key === "ArrowUp" ? -1 : 1;
};

export const rowTarget = (
  root: HTMLElement,
  { does, at }: Pick<RowResult, "does" | "at">,
): HTMLElement | null => {
  const row = root.querySelector(":scope > .culmen-field-list__rows")?.children[at];
  const add = root.querySelector<HTMLElement>(":scope > .culmen-field-list__add");
  if (!row) return add;
  const menu = row.querySelector<HTMLElement>(
    ":scope > .culmen-field-list__header > .culmen-field-list__menu",
  );
  const fields = row.querySelector<HTMLElement>(":scope > .culmen-field-list__fields")!;
  const [field] = tabbable(fields);
  return (does === "add" ? (field ?? menu) : (menu ?? field)) ?? add;
};
