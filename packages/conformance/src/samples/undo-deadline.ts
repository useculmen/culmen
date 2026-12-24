import type { UndoState } from "@culmen/core";

export const undoNow = new Date(2026, 4, 12, 15, 8).getTime();

const minute = 60_000;

export const undoSamples: readonly UndoState[] = [
  { until: undoNow + 172 * minute, detail: "The order ships then." },
  { until: undoNow + 28 * minute },
  { until: undoNow + 45_000 },
  { until: undoNow + 28 * minute, status: "running" },
  { until: undoNow + 28 * minute, status: "failed", detail: "The bank did not answer." },
  { status: "done" },
  { until: undoNow - 3 * minute },
  { status: "impossible", detail: "The email was delivered." },
];
