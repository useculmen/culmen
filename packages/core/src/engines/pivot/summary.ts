import { isEmpty } from "../../filter.ts";
import type { PivotSummary } from "./source.ts";

export const pivotSummaries = ["sum", "count", "average", "min", "max"] as const;

export interface Tally {
  count: number;
  numbers: number;
  sum: number;
  min: number;
  max: number;
}

export const newTally = (): Tally => ({
  count: 0,
  numbers: 0,
  sum: 0,
  min: Infinity,
  max: -Infinity,
});

export const isMissing = (value: unknown) => isEmpty(value) || Number.isNaN(value);

export const addToTally = (tally: Tally, value: unknown) => {
  if (isMissing(value)) return;
  tally.count += 1;
  const number =
    typeof value === "number" || typeof value === "bigint" ? Number(value) : Number.NaN;
  if (!Number.isFinite(number)) return;
  tally.numbers += 1;
  tally.sum += number;
  if (number < tally.min) tally.min = number;
  if (number > tally.max) tally.max = number;
};

export const readTally = (tally: Tally, summary: PivotSummary): number | null => {
  if (summary === "count") return tally.count;
  if (tally.numbers === 0) return null;
  return summary === "average" ? tally.sum / tally.numbers : tally[summary];
};
