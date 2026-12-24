import type { ActivityEntry } from "@culmen/core";
import {
  createMemoryRows,
  writeToRows,
  type CellEdit,
  type RowSource,
} from "@culmen/core/engines/grid";
import { createStagedChanges, isWaiting, type StagedChange } from "@culmen/core/engines/operate";
import { createSignal, onSettled } from "solid-js";
import { columns } from "./columns.tsx";
import { showTime } from "./format.ts";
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
  const [all, setAll] = createSignal<readonly Order[]>(received);
  const [waiting, setWaiting] = createSignal<readonly StagedChange[]>([]);

  const log = (orderId: string, entry: ActivityEntry) =>
    setEntries((logged) => ({
      ...logged,
      [orderId]: [...(logged[orderId] ?? []), { time: showTime(new Date()), ...entry }],
    }));

  const commit = async (edits: readonly CellEdit[]) => {
    const results = await rows.commit(edits);
    for (const [at, { rowId, key, value }] of edits.entries())
      if (results[at]!.status === "saved")
        log(rowId, { title: `${labelOf(key)} changed to ${String(value ?? "") || "empty"}` });
    return results;
  };
  const source: RowSource<Order> = { ...rows, commit };
  const staged = createStagedChanges({ write: writeToRows(source) });

  const refresh = async () => {
    const page = await rows.query(everything, new AbortController().signal);
    setAll(page.rows.map(({ data }) => data));
  };

  onSettled(() => {
    const stops = [
      rows.subscribe(() => void refresh()),
      staged.subscribe(() => setWaiting(staged.changes().filter(isWaiting))),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  });

  return {
    source,
    staged,
    waiting,
    all,
    find: (id: string) => all().find((order) => order.id === id),
    historyOf: (id: string) => [...(past.get(id) ?? []), ...(entries()[id] ?? [])],
    log,
    update: async (id: string, key: keyof Order, value: unknown) => {
      const [row] = await rows.get([id], new AbortController().signal);
      if (!row) return false;
      const [result] = await commit([{ rowId: id, key, value, version: row.version }]);
      return result?.status === "saved";
    },
  };
};

export type Orders = ReturnType<typeof createOrders>;
