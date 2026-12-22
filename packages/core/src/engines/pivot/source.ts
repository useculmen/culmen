import type { FilterRule } from "../../filter.ts";
import type { pivotSummaries } from "./summary.ts";

export type PivotSummary = (typeof pivotSummaries)[number];

export interface PivotMeasure {
  key: string;
  summary: PivotSummary;
}

export interface PivotLayout {
  rows: readonly string[];
  columns: readonly string[];
  measures: readonly PivotMeasure[];
}

export interface PivotQuery extends PivotLayout {
  filters: readonly FilterRule[];
}

export type PivotValue = string | number | boolean | null;

export interface PivotCell {
  row: readonly PivotValue[];
  column: readonly PivotValue[];
  values: readonly (number | null)[];
}

export interface PivotSource {
  query: (
    query: PivotQuery,
    signal: AbortSignal,
  ) => Promise<readonly PivotCell[]> | readonly PivotCell[];
  subscribe?: (onChange: () => void) => () => void;
}
