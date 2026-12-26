import { sameValue } from "../../same-value.ts";
import type { Field, ListField } from "./fields.ts";
import { enteredText, enteredValue, type FormEntries } from "./read-form-data.ts";
import {
  inputNamesOf,
  ownValue,
  settledValue,
  textOf,
  typedValue,
  valuesOf,
  type Values,
} from "./values.ts";

export interface Cell {
  value: unknown;
  text?: string;
  isUnreadable?: boolean;
  refusal?: string;
  rows?: readonly Row[];
}

export interface Refusal {
  readonly text?: string | undefined;
}

export interface Row {
  id: string;
  cells: ReadonlyMap<string, Cell>;
}

export interface Place {
  key: string;
  path: string;
  name: string;
  field: Field;
  cell: Cell;
  row?: string;
}

const noCell: Cell = { value: undefined };

export const cellIn = (row: Row, name: string): Cell => row.cells.get(name) ?? noCell;

const read = new WeakMap<Cell | Row, { field: Field; value: unknown }>();

const readOnce = <T>(part: Cell | Row, field: Field, make: () => T): T => {
  const known = read.get(part);
  if (known?.field === field) return known.value as T;
  const value = make();
  read.set(part, { field, value });
  return value;
};

const rowValues = (field: ListField, row: Row): Values =>
  readOnce(row, field, () =>
    valuesOf(field.fields, (name, one) => valueIn(one, cellIn(row, name))),
  );

export const valueIn = (field: Field, cell: Cell): unknown =>
  readOnce(cell, field, () => {
    if (field.type !== "list") return settledValue(field, cell.value);
    const rows = (cell.rows ?? []).map((row) => rowValues(field, row));
    return rows.length > 0 ? rows : undefined;
  });

export const typedCell = (
  field: Field,
  text: string,
  isUnreadable: boolean,
  last: Cell = noCell,
): Cell => ({
  value: isUnreadable ? undefined : typedValue(field, text, last.value),
  text,
  ...(isUnreadable && { isUnreadable }),
});

export const newRow = (
  fields: readonly Field[],
  values: Values,
  newId: () => string,
  id = newId(),
): Row => ({
  id,
  cells: new Map(
    fields.map((field) => [field.name, cellWith(field, ownValue(values, field.name), newId)]),
  ),
});

export const cellWith = (
  field: Field,
  value: unknown,
  newId: () => string,
  last: Cell = noCell,
): Cell => {
  if (field.type !== "list") return { value: value ?? undefined };
  const { fields } = field;
  const given = (settledValue(field, value) ?? []) as readonly Values[];
  const unused = new Map((last.rows ?? []).map((row, index) => [index, row]));
  const take = (index: number | undefined) => {
    const row = index === undefined ? undefined : unused.get(index);
    if (row) unused.delete(index!);
    return row;
  };
  const same = given.map((values) =>
    take([...unused].find(([, row]) => sameValue(rowValues(field, row), values))?.[0]),
  );
  return {
    value: undefined,
    rows: given.map(
      (values, index) => same[index] ?? newRow(fields, values, newId, take(index)?.id ?? newId()),
    ),
  };
};

export const placesOf = (
  fields: readonly Field[],
  cells: ReadonlyMap<string, Cell>,
): readonly Place[] =>
  fields.flatMap((field): Place[] => {
    const { name } = field;
    const cell = cells.get(name) ?? noCell;
    const own: Place = { key: name, path: name, name, field, cell };
    if (field.type !== "list") return [own];
    return [
      own,
      ...(cell.rows ?? []).flatMap((row, index) =>
        field.fields.map((one) => ({
          key: `${name}/${row.id}/${one.name}`,
          path: `${name}.${index}.${one.name}`,
          name,
          field: one,
          cell: cellIn(row, one.name),
          row: row.id,
        })),
      ),
    ];
  });

export const placeAt = (places: readonly Place[], path: string): Place | undefined =>
  places.find(
    (place) => place.path === path || inputNamesOf(place.field, place.path).includes(path),
  );

export const refusedCell = (cell: Cell, refusal: Refusal | undefined): Cell => {
  if (cell.isUnreadable === (refusal && true) && cell.refusal === refusal?.text) return cell;
  const { isUnreadable: _, refusal: __, ...rest } = cell;
  if (!refusal) return rest;
  const { text } = refusal;
  return { ...rest, isUnreadable: true, ...(text !== undefined && { refusal: text }) };
};

export const shownText = (field: Field, cell: Cell): string =>
  cell.text ?? textOf(field, cell.value);

export const adoptedCell = (
  field: Field,
  cell: Cell,
  entries: FormEntries,
  path: string,
  unreadable: ReadonlySet<string>,
  drawnByApp: ReadonlySet<string>,
  control = path,
): Cell => {
  const isDrawnByApp = drawnByApp.has(control);
  if (field.type === "list") {
    if (isDrawnByApp) return cell;
    return {
      ...cell,
      rows: (cell.rows ?? []).map((row, index) => ({
        ...row,
        cells: new Map(
          field.fields.map((one) => [
            one.name,
            adoptedCell(
              one,
              cellIn(row, one.name),
              entries,
              `${path}.${index}.${one.name}`,
              unreadable,
              drawnByApp,
              `${path}.${one.name}`,
            ),
          ]),
        ),
      })),
    };
  }
  if (field.type === "custom") return cell;
  const saysNothingWhenAbsent = field.type === "boolean" || field.type === "choices";
  if (saysNothingWhenAbsent && isDrawnByApp) return cell;
  if (!saysNothingWhenAbsent && !inputNamesOf(field, path).some((name) => entries.has(name)))
    return cell;
  if (saysNothingWhenAbsent || isDrawnByApp || field.type === "date-range") {
    const value = enteredValue(field, entries, path);
    return Number.isNaN(value) || sameValue(settledValue(field, value), valueIn(field, cell))
      ? cell
      : { value };
  }
  const text = enteredText(entries, path) ?? "";
  const isUnreadable = unreadable.has(path);
  return text === shownText(field, cell) && !isUnreadable
    ? cell
    : typedCell(field, text, isUnreadable, cell);
};
