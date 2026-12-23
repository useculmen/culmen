import { filterFieldType, type FilterField } from "../../filter.ts";
import type { PivotLayout, PivotMeasure, PivotSummary } from "./source.ts";
import { pivotSummaries } from "./summary.ts";

export interface PivotField extends FilterField {
  format?: (value: unknown) => string;
}

export type PivotAxis = "rows" | "columns";

export type PivotZone = keyof PivotLayout;

export const summariesOf = (field: PivotField): readonly PivotSummary[] =>
  filterFieldType(field) === "number" ? pivotSummaries : ["count"];

export const sameMeasure = (a: PivotMeasure, b: PivotMeasure) =>
  a.key === b.key && a.summary === b.summary;

export const freeSummaries = (
  { measures }: PivotLayout,
  field: PivotField,
): readonly PivotSummary[] =>
  summariesOf(field).filter(
    (summary) => !measures.some((measure) => sameMeasure(measure, { key: field.key, summary })),
  );

export const placeOnAxis = (layout: PivotLayout, key: string, axis: PivotAxis): PivotLayout => {
  const without = (keys: readonly string[]) => keys.filter((entry) => entry !== key);
  const next = { ...layout, rows: without(layout.rows), columns: without(layout.columns) };
  return { ...next, [axis]: [...next[axis], key] };
};

export const addMeasure = (layout: PivotLayout, field: PivotField): PivotLayout => {
  const [summary] = freeSummaries(layout, field);
  return summary
    ? { ...layout, measures: [...layout.measures, { key: field.key, summary }] }
    : layout;
};

export const setSummary = (
  layout: PivotLayout,
  at: number,
  summary: PivotSummary,
): PivotLayout => ({
  ...layout,
  measures: layout.measures.map((measure, index) =>
    index === at ? { ...measure, summary } : measure,
  ),
});

const editZone = (
  layout: PivotLayout,
  zone: PivotZone,
  edit: <I>(items: readonly I[]) => readonly I[],
): PivotLayout =>
  zone === "measures"
    ? { ...layout, measures: edit(layout.measures) }
    : { ...layout, [zone]: edit(layout[zone]) };

export const removeAt = (layout: PivotLayout, zone: PivotZone, at: number): PivotLayout =>
  editZone(layout, zone, (items) => items.toSpliced(at, 1));

export const moveBy = (layout: PivotLayout, zone: PivotZone, at: number, by: 1 | -1): PivotLayout =>
  editZone(layout, zone, (items) => {
    const to = at + by;
    return to < 0 || to >= items.length
      ? items
      : items.toSpliced(at, 1).toSpliced(to, 0, items[at]!);
  });
