import type { ActivityEntry, UndoState } from "@culmen/core";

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

export const undoEntries: readonly ActivityEntry[] = [
  {
    id: "email",
    title: "Emailed the customer about order 1042",
    time: "2:31 PM",
    undo: { status: "impossible", detail: "The email was delivered." },
  },
  {
    id: "first-refund",
    title: "Refunded $18.00 for order 1039",
    time: "2:35 PM",
    undo: { until: undoNow - 3 * minute },
  },
  {
    id: "pause",
    title: "Paused the subscription of Ana Ruiz",
    time: "2:50 PM",
    undo: { status: "done" },
  },
  {
    id: "address",
    title: "Changed the delivery address of order 1051",
    time: "2:55 PM",
    undo: { until: undoNow + 172 * minute, detail: "The order ships then." },
  },
  {
    id: "refund",
    title: "Refunded $42.00 for order 1042",
    time: "3:06 PM",
    undo: { until: undoNow + 28 * minute },
  },
];
