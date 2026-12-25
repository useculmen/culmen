import { afterEach, expect, test, vi } from "vitest";
import {
  connectRows,
  createMemoryRows,
  serveRows,
  type RowSource,
  type WorkerPort,
} from "./index.ts";

interface Task {
  id: string;
  points: number;
}

const channels: MessageChannel[] = [];

afterEach(() => {
  for (const { port1, port2 } of channels.splice(0)) {
    port1.close();
    port2.close();
  }
});

const connect = (
  change: (rows: Required<RowSource<Task>>) => Required<RowSource<Task>> = (rows) => rows,
) => {
  const channel = new MessageChannel();
  channels.push(channel);
  const rows = createMemoryRows<Task>({
    rows: Array.from({ length: 500 }, (_, at) => ({ id: `t${at}`, points: (at * 7) % 500 })),
    getRowId: ({ id }) => id,
  });
  serveRows(change(rows), channel.port1);
  return connectRows<Task>(channel.port2);
};

const { signal } = new AbortController();
const sorted = {
  filters: [],
  sorts: [{ key: "points", direction: "ascending" }],
  limit: 2,
} as const;

test("rows on the other side answer queries, edits and changes", async () => {
  const rows = connect();
  const changed = vi.fn();
  rows.subscribe(changed);
  const page = await rows.query({ ...sorted, offset: 1 }, signal);
  expect(page.total).toBe(500);
  expect(page.rows.map(({ data }) => data.points)).toEqual([1, 2]);
  const { id, version } = page.rows[0]!;
  expect(await rows.commit([{ rowId: id, key: "points", value: 900, version }])).toEqual([
    { status: "saved", version: "1" },
  ]);
  expect(changed).toHaveBeenCalledWith([id]);
  const [row] = await rows.get([id], signal);
  expect(row!.data.points).toBe(900);
  const order = { filters: [], sorts: sorted.sorts };
  expect(await rows.locate([id, "gone"], order, signal)).toEqual([{ index: 1 }, null]);
  const again = await rows.query({ ...sorted, offset: 1 }, signal);
  expect(again.rows[0]!.id).toBe(id);
});

test("a failure and a stopped question reach the asker", async () => {
  const query = vi.fn((_query: unknown, given: AbortSignal) =>
    given.aborted ? Promise.reject(new Error("late")) : Promise.reject(new Error("No rows today")),
  );
  const rows = connect((source) => ({ ...source, query }));
  await expect(rows.query({ ...sorted, offset: 0 }, signal)).rejects.toThrow("No rows today");
  const slow = connect((source) => ({ ...source, query: () => new Promise(() => {}) }));
  const controller = new AbortController();
  const answer = slow.query({ ...sorted, offset: 0 }, controller.signal);
  controller.abort();
  await expect(answer).rejects.toThrow(/abort/i);
});

test("two grids that share a worker each get their own answers", async () => {
  const channel = new MessageChannel();
  channels.push(channel);
  const rows = createMemoryRows<Task>({
    rows: [
      { id: "a", points: 1 },
      { id: "b", points: 2 },
    ],
    getRowId: ({ id }) => id,
  });
  serveRows(rows, channel.port1);
  const [first, second] = [connectRows<Task>(channel.port2), connectRows<Task>(channel.port2)];
  const answers = await Promise.all([first.get(["a"], signal), second.get(["b"], signal)]);
  expect(answers.map(([row]) => row?.id)).toEqual(["a", "b"]);
});

test("a worker that cannot start refuses later questions instead of keeping them waiting", async () => {
  const worker = Object.assign(new EventTarget(), { postMessage: () => {} });
  const rows = connectRows<Task>(worker as unknown as WorkerPort);
  const first = rows.query({ ...sorted, offset: 0 }, signal);
  worker.dispatchEvent(Object.assign(new Event("error"), { message: "Not found" }));
  await expect(first).rejects.toThrow("Not found");
  await expect(rows.query({ ...sorted, offset: 0 }, signal)).rejects.toThrow("Not found");
});
