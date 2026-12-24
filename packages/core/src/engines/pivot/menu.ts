import type { PivotTranslate } from "./arrange.ts";
import {
  addMeasure,
  freeSummaries,
  moveBy,
  placeOnAxis,
  removeAt,
  setSummary,
  summariesOf,
  type PivotField,
  type PivotZone,
} from "./layout.ts";
import type { PivotLayout } from "./source.ts";

export interface PivotPlace {
  zone: PivotZone;
  at: number;
}

export interface PivotStep {
  label: string;
  isDisabled?: boolean;
  reason: "field-add" | "field-move" | "field-remove" | "summary-change";
  layout: PivotLayout;
  place: PivotPlace;
  said: string;
}

export interface PivotMenu extends PivotPlace {
  label: string;
  summary: number;
  summaries: readonly PivotStep[];
  steps: readonly PivotStep[];
}

const labelOf = (fields: readonly PivotField[], key: string) =>
  fields.find((field) => field.key === key)?.label ?? key;

export const pivotItems = (
  layout: PivotLayout,
  fields: readonly PivotField[],
  zone: PivotZone,
  t: PivotTranslate,
): string[] =>
  zone === "measures"
    ? layout.measures.map(({ key, summary }) =>
        t(`pivotTable.${summary}`, { field: labelOf(fields, key) }),
      )
    : layout[zone].map((key) => labelOf(fields, key));

export const addableFields = (
  layout: PivotLayout,
  fields: readonly PivotField[],
  zone: PivotZone,
): readonly PivotField[] =>
  fields.filter((field) =>
    zone === "measures"
      ? freeSummaries(layout, field).length > 0
      : !layout[zone].includes(field.key),
  );

export const pivotAddMenu = (
  layout: PivotLayout,
  fields: readonly PivotField[],
  zone: PivotZone,
  t: PivotTranslate,
): PivotMenu => {
  const name = t(`pivotTable.${zone}`);
  return {
    zone,
    at: -1,
    label: t("pivotTable.add", { zone: name }),
    summary: -1,
    summaries: [],
    steps: addableFields(layout, fields, zone).map((field) => ({
      label: field.label,
      reason: "field-add",
      layout:
        zone === "measures" ? addMeasure(layout, field) : placeOnAxis(layout, field.key, zone),
      place: { zone, at: layout[zone].length },
      said: t("pivotTable.added", { field: field.label, zone: name }),
    })),
  };
};

export const pivotFieldMenu = (
  layout: PivotLayout,
  fields: readonly PivotField[],
  { zone, at }: PivotPlace,
  t: PivotTranslate,
): PivotMenu => {
  const label = pivotItems(layout, fields, zone, t)[at]!;
  const measure = zone === "measures" ? layout.measures[at] : undefined;
  const measured = measure && fields.find((field) => field.key === measure.key);
  const summaries = measured ? summariesOf(measured) : [];
  const free = measured ? freeSummaries(layout, measured) : [];
  const moved = (next: PivotLayout, place: PivotPlace) => ({
    reason: "field-move" as const,
    layout: next,
    place,
    said: t("pivotTable.moved", {
      field: label,
      zone: t(`pivotTable.${place.zone}`),
      position: place.at + 1,
    }),
  });
  const step = (by: -1 | 1): PivotStep => ({
    label: t(by < 0 ? "pivotTable.moveEarlier" : "pivotTable.moveLater"),
    isDisabled: at + by < 0 || at + by >= layout[zone].length,
    ...moved(moveBy(layout, zone, at, by), { zone, at: at + by }),
  });
  const across = (): PivotStep[] => {
    if (zone === "measures") return [];
    const other = zone === "rows" ? "columns" : "rows";
    return [
      {
        label: t(other === "rows" ? "pivotTable.moveToRows" : "pivotTable.moveToColumns"),
        ...moved(placeOnAxis(layout, layout[zone][at]!, other), {
          zone: other,
          at: layout[other].length,
        }),
      },
    ];
  };
  return {
    zone,
    at,
    label,
    summary: summaries.findIndex((summary) => summary === measure?.summary),
    summaries: summaries.map((summary) => {
      const said = t(`pivotTable.${summary}`, { field: measured!.label });
      return {
        label: said,
        isDisabled: summary !== measure?.summary && !free.includes(summary),
        reason: "summary-change",
        layout: setSummary(layout, at, summary),
        place: { zone, at },
        said,
      };
    }),
    steps: [
      step(-1),
      step(1),
      ...across(),
      {
        label: t("pivotTable.remove"),
        reason: "field-remove",
        layout: removeAt(layout, zone, at),
        place: { zone, at },
        said: t("pivotTable.removed", { field: label, zone: t(`pivotTable.${zone}`) }),
      },
    ],
  };
};
