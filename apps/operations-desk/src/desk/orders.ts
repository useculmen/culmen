import type { ActivityEntry, UndoState } from "@culmen/core";
import {
  createMemoryRows,
  writeToRows,
  type CellEdit,
  type RowSource,
} from "@culmen/core/engines/grid";
import { createStagedChanges, isWaiting } from "@culmen/core/engines/operate";
import { createStoreSignal } from "@culmen/solid/store-signal";
import { createSignal } from "solid-js";
import { columns } from "./columns.tsx";
import { showTime } from "./format.ts";
import { createOutbox } from "./outbox.ts";
import { sampleHistory, sampleOrders, type Order } from "./sample.ts";

const everything = { filters: [], sorts: [], offset: 0, limit: Infinity };

const labelOf = (key: string) => columns.find((column) => column.key === key)?.header ?? key;

export const createOrders = () => {
  const received = sampleOrders();
  const past = new Map(received.map((order) => [order.id, sampleHistory(order)]));
  const rows = createMemoryRows({ rows: received, getRowId: ({ id }) => id });
  const [entries, setEntries] = createSignal<Readonly<Record<string, readonly ActivityEntry[]>>>(
    {},
  );

  const log = (orderId: string, entry: ActivityEntry) =>
    setEntries((logged) => ({
      ...logged,
      [orderId]: [...(logged[orderId] ?? []), { time: showTime(new Date()), ...entry }],
    }));

  const outbox = createOutbox();
  let emails = 0;

  const setUndo = (orderId: string, entryId: string, undo: UndoState) =>
    setEntries((logged) => ({
      ...logged,
      [orderId]: logged[orderId]!.map((entry) =>
        entry.id === entryId ? { ...entry, undo: { ...entry.undo, ...undo } } : entry,
      ),
    }));

  const commit = async (edits: readonly CellEdit[]) => {
    const results = await rows.commit(edits);
    for (const [at, { rowId, key, value, by }] of edits.entries())
      if (results[at]!.status === "saved")
        log(rowId, {
          title: `${labelOf(key)} changed to ${String(value ?? "") || "empty"}`,
          ...(by?.kind === "agent" && { detail: "Suggested by the assistant" }),
        });
    return results;
  };
  const source: RowSource<Order> = { ...rows, commit };
  const staged = createStagedChanges({ write: writeToRows(source) });

  const all = createStoreSignal(rows.subscribe, () =>
    rows.query(everything, new AbortController().signal).rows.map(({ data }) => data),
  );
  const waiting = createStoreSignal(staged.subscribe, () => staged.changes().filter(isWaiting));

  return {
    source,
    staged,
    waiting,
    all,
    find: (id: string) => all().find((order) => order.id === id),
    historyOf: (id: string) => [...(past.get(id) ?? []), ...(entries()[id] ?? [])],
    email: (orderId: string, message: string) => {
      const id = `email-${++emails}`;
      log(orderId, {
        id,
        title: "The assistant wrote to the customer",
        detail: message,
        undo: { until: outbox.add(id), detail: "Emails are sent when the time is over." },
      });
    },
    undoEmail: async (orderId: string, id: string) => {
      setUndo(orderId, id, { status: "running" });
      setUndo(
        orderId,
        id,
        (await outbox.takeBack(id))
          ? { status: "done", detail: "The email was not sent." }
          : { status: "failed", detail: "The email had already left." },
      );
    },
    holdEmail: async (orderId: string, id: string) => {
      const until = await outbox.holdLonger(id);
      if (until !== undefined) setUndo(orderId, id, { until });
    },
    update: async (id: string, key: keyof Order, value: unknown) => {
      const [row] = rows.get([id], new AbortController().signal);
      if (!row) return false;
      const [result] = await commit([{ rowId: id, key, value, version: row.version }]);
      return result?.status === "saved";
    },
  };
};

export type Orders = ReturnType<typeof createOrders>;
