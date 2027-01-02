import type { ActivityEntry, UndoItem, UndoState } from "@culmen/core";
import {
  createMemoryRows,
  writeToRows,
  type CellEdit,
  type RowSource,
} from "@culmen/core/engines/grid";
import { restorePreview, type HistoryActor, type HistoryEntry } from "@culmen/core/engines/history";
import { createStagedChanges, isWaiting } from "@culmen/core/engines/operate";
import { createStoreSignal } from "@culmen/solid/store-signal";
import { createSignal } from "solid-js";
import { showTime } from "./format.ts";
import { createOutbox } from "./outbox.ts";
import { sampleHistory, sampleOrders, type Order } from "./sample.ts";

const everything = { filters: [], sorts: [], offset: 0, limit: Infinity };

const you: HistoryActor = { kind: "person", id: "you", name: "You" };

export const createOrders = () => {
  const received = sampleOrders();
  const past = new Map(received.map((order) => [order.id, sampleHistory(order)]));
  const rows = createMemoryRows({ rows: received, getRowId: ({ id }) => id });
  const [entries, setEntries] = createSignal<Readonly<Record<string, readonly ActivityEntry[]>>>(
    {},
  );
  const [changed, setChanged] = createSignal<Readonly<Record<string, readonly HistoryEntry[]>>>({});
  const historyOf = (id: string) => [...(changed()[id] ?? []), ...(past.get(id) ?? [])];

  const log = (orderId: string, entry: ActivityEntry) =>
    setEntries((logged) => ({
      ...logged,
      [orderId]: [...(logged[orderId] ?? []), { time: showTime(new Date()), ...entry }],
    }));

  const outbox = createOutbox();
  let requests = 0;

  const setUndo = (undoOf: (id: string) => UndoState | undefined) =>
    setEntries((logged) =>
      Object.fromEntries(
        Object.entries(logged).map(([orderId, all]) => [
          orderId,
          all.map((entry) => {
            const undo = entry.id && undoOf(entry.id);
            return undo ? { ...entry, undo: { ...entry.undo, ...undo } } : entry;
          }),
        ]),
      ),
    );

  const commit = async (edits: readonly CellEdit[], restoredFrom?: string) => {
    const old = edits.map(({ rowId }) => rows.get([rowId])[0]?.data);
    const results = await rows.commit(edits);
    for (const [at, { rowId, key, value: after, by = you }] of edits.entries())
      if (results[at]!.status === "saved") {
        const entry = {
          id: crypto.randomUUID(),
          time: new Date().toISOString(),
          by,
          changes: [{ field: key, before: old[at]?.[key as keyof Order], after }],
          canRestore: after !== "Cancelled",
          ...(restoredFrom && { restoredFrom }),
        };
        setChanged((all) => ({ ...all, [rowId]: [entry, ...(all[rowId] ?? [])] }));
      }
    return results;
  };
  const update = async (id: string, key: string, value: unknown, restoredFrom?: string) => {
    const [row] = rows.get([id]);
    if (!row) return false;
    const [result] = await commit([{ rowId: id, key, value, version: row.version }], restoredFrom);
    return result?.status === "saved";
  };
  const source: RowSource<Order> = { ...rows, commit: (edits) => commit(edits) };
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
    historyOf,
    emailLogOf: (id: string) => entries()[id] ?? [],
    email: (orderIds: readonly string[], message: string) => {
      const request = `emails-${++requests}`;
      for (const orderId of orderIds) {
        const id = `${request}/${orderId}`;
        log(orderId, {
          id,
          title: "The assistant wrote to the customer",
          description: message,
          undo: { until: outbox.add(id), description: "Emails are sent when the time is over." },
        });
      }
      return request;
    },
    emailsOf: (request: string): readonly UndoItem[] =>
      Object.values(entries())
        .flat()
        .flatMap(({ id, undo }) =>
          id?.startsWith(`${request}/`)
            ? { id, status: undo?.status ?? "idle", ...(undo?.until && { until: undo.until }) }
            : [],
        ),
    undoEmails: async (ids: readonly string[]) => {
      setUndo((id) => (ids.includes(id) ? { status: "running" } : undefined));
      const back = await outbox.takeBack(ids);
      setUndo((id) => {
        if (!ids.includes(id)) return undefined;
        return back.has(id)
          ? { status: "done", description: "The email was not sent." }
          : { status: "failed", description: "The email had already left." };
      });
    },
    holdEmails: async (ids: readonly string[]) => {
      const times = await outbox.holdLonger(ids);
      setUndo((id) => (times.has(id) ? { until: times.get(id)! } : undefined));
    },
    update,
    restore: async (id: string, entryId: string) => {
      for (const { field, after } of restorePreview(historyOf(id), entryId).back)
        if (!(await update(id, field, after, entryId))) throw new Error("Not saved");
    },
  };
};

export type Orders = ReturnType<typeof createOrders>;
