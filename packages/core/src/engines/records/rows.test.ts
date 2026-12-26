import { expect, test, vi } from "vitest";
import { createMemoryRows, type GridPage, type GridQuery, type RowSource } from "../grid/index.ts";
import { createRecordRows, type RecordRowsState } from "./index.ts";

const order = { filters: [], sorts: [] };

const pageOf = (total: number, ...ids: string[]): GridPage<string> => ({
  total,
  rows: ids.map((id) => ({ id, version: "0", data: id })),
});

const broken = () => {
  throw new Error("Broken");
};

const setUp = () => {
  const asked: {
    query: GridQuery;
    signal: AbortSignal;
    answer: PromiseWithResolvers<GridPage<string>>;
  }[] = [];
  const seen: RecordRowsState<string>[] = [];
  const listeners = new Set<(ids: readonly string[]) => void>();
  const source: RowSource<string> = {
    query: (query, signal) => {
      const answer = Promise.withResolvers<GridPage<string>>();
      asked.push({ query, signal, answer });
      return answer.promise;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const rows = createRecordRows(source, (state) => seen.push(state));
  const answer = async (at: number, page: GridPage<string>) => {
    asked[at]!.answer.resolve(page);
    await asked[at]!.answer.promise;
  };
  const refuse = async (at: number) => {
    asked[at]!.answer.reject(new Error("Offline"));
    await asked[at]!.answer.promise.catch(() => {});
  };
  const changeSource = () => {
    for (const listener of listeners) listener([]);
  };
  return { answer, asked, changeSource, listeners, refuse, rows, seen };
};

test("asks for one page and keeps the old rows while the next one loads", async () => {
  const { answer, asked, rows } = setUp();
  expect(rows.state()).toEqual({
    rows: [],
    total: null,
    page: 1,
    loading: true,
    failed: false,
    outdated: false,
  });
  rows.ask(order, 1, 2);
  await answer(0, pageOf(3, "a", "b"));
  const first = { rows: ["a", "b"], total: 3, page: 1, loading: false };
  expect(rows.state()).toMatchObject(first);
  rows.ask(order, 2, 2);
  expect(asked[1]!.query).toEqual({ ...order, offset: 2, limit: 2 });
  expect(rows.state()).toMatchObject({ ...first, loading: true });
  await answer(1, pageOf(3, "c"));
  expect(rows.state()).toMatchObject({ rows: ["c"], page: 2, loading: false });
});

test("asking for the same again asks nothing", () => {
  const { asked, rows } = setUp();
  rows.ask(order, 1, 2);
  rows.ask({ filters: [], sorts: [] }, 1, 2);
  expect(asked).toHaveLength(1);
});

test("drops an answer that arrives late, and a late failure", async () => {
  const { answer, asked, refuse, rows, seen } = setUp();
  rows.ask(order, 1, 2);
  rows.ask(order, 2, 2);
  rows.ask(order, 3, 2);
  expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, true, false]);
  await answer(2, pageOf(6, "e", "f"));
  const count = seen.length;
  await answer(0, pageOf(6, "a", "b"));
  await refuse(1);
  expect(seen).toHaveLength(count);
  expect(rows.state()).toMatchObject({ rows: ["e", "f"], page: 3, failed: false });
});

test("a failure keeps the rows, says that they are old, and can be tried again", async () => {
  const { answer, asked, refuse, rows } = setUp();
  rows.ask(order, 1, 2);
  await refuse(0);
  expect(rows.state()).toMatchObject({
    loading: false,
    failed: true,
    outdated: false,
    total: null,
  });
  rows.retry();
  rows.retry();
  expect(asked).toHaveLength(2);
  expect(rows.state()).toMatchObject({ loading: true, failed: false });
  await answer(1, pageOf(4, "a", "b"));
  rows.ask(order, 2, 2);
  await refuse(2);
  expect(rows.state()).toMatchObject({ rows: ["a", "b"], failed: true, outdated: true });
  rows.retry();
  expect(asked[3]!.query.offset).toBe(2);
  await answer(3, pageOf(4, "c", "d"));
  expect(rows.state()).toMatchObject({ rows: ["c", "d"], failed: false, outdated: false });
});

test("an answer that is no page counts as a failure", async () => {
  const { answer, rows } = setUp();
  rows.ask(order, 1, 2);
  await answer(0, undefined as unknown as GridPage<string>);
  expect(rows.state()).toMatchObject({ loading: false, failed: true });
});

test("a change in the source marks the rows as old and loads them again", async () => {
  const { answer, asked, changeSource, rows } = setUp();
  changeSource();
  rows.ask(order, 1, 2);
  await answer(0, pageOf(2, "a", "b"));
  changeSource();
  expect(rows.state()).toMatchObject({ rows: ["a", "b"], loading: true, outdated: true });
  await answer(1, pageOf(1, "b"));
  expect(rows.state()).toMatchObject({ rows: ["b"], total: 1, loading: false, outdated: false });
  expect(asked).toHaveLength(2);
});

test("changes during a load ask once more after it, so steady changes never hold back the rows", async () => {
  const { answer, asked, changeSource, rows } = setUp();
  rows.ask(order, 1, 2);
  changeSource();
  changeSource();
  expect(asked).toHaveLength(1);
  expect(rows.state().outdated).toBe(false);
  await answer(0, pageOf(1, "a"));
  expect(rows.state()).toMatchObject({ rows: ["a"], loading: true, outdated: true });
  expect(asked).toHaveLength(2);
  await answer(1, pageOf(1, "b"));
  expect(rows.state()).toMatchObject({ rows: ["b"], loading: false, outdated: false });
  expect(asked).toHaveLength(2);
});

test("a refresh loads now, or once more after the query that is running", async () => {
  const { answer, asked, rows } = setUp();
  rows.refresh();
  expect(asked).toHaveLength(0);
  rows.ask(order, 1, 2);
  await answer(0, pageOf(2, "a", "b"));
  rows.refresh();
  expect(asked).toHaveLength(2);
  rows.refresh();
  expect(asked).toHaveLength(2);
  await answer(1, pageOf(2, "a", "b"));
  expect(asked).toHaveLength(3);
  await answer(2, pageOf(1, "b"));
  expect(rows.state()).toMatchObject({ rows: ["b"], loading: false, outdated: false });
  expect(asked).toHaveLength(3);
});

test("starts from the rows that were held", () => {
  const { rows } = setUp();
  const held = { ...rows.state(), rows: ["a", "b"], total: 3, loading: false };
  const seen: RecordRowsState<string>[] = [];
  const next = createRecordRows(
    { query: () => new Promise<GridPage<string>>(() => {}) },
    (state) => seen.push(state),
    held,
  );
  expect(next.state()).toBe(held);
  next.ask(order, 1, 2);
  expect(seen).toMatchObject([{ rows: ["a", "b"], total: 3, loading: true }]);
});

test("goes back to the last page when the page no longer exists", async () => {
  const { answer, asked, rows, seen } = setUp();
  rows.ask(order, 5, 2);
  await answer(0, pageOf(3));
  expect(asked[1]!.query.offset).toBe(2);
  expect(seen.every(({ loading }) => loading)).toBe(true);
  await answer(1, pageOf(3, "c"));
  expect(rows.state()).toMatchObject({ rows: ["c"], page: 2, loading: false });
});

test("ends on page 1 when no row is left", async () => {
  const { answer, asked, rows } = setUp();
  rows.ask(order, 3, 2);
  await answer(0, pageOf(0));
  await answer(1, pageOf(0));
  expect(asked).toHaveLength(2);
  expect(rows.state()).toMatchObject({ rows: [], total: 0, page: 1, loading: false });
});

test("rows in memory come at once, without a loading state", async () => {
  const source = createMemoryRows({
    rows: [{ id: "a" }, { id: "b" }, { id: "c" }],
    getRowId: ({ id }) => id,
  });
  const seen: RecordRowsState<{ id: string }>[] = [];
  const rows = createRecordRows(source, (state) => seen.push(state));
  rows.ask(order, 9, 2);
  expect(seen).toMatchObject([{ rows: [{ id: "c" }], total: 3, page: 2, loading: false }]);
  await source.commit([{ rowId: "c", key: "name", value: "Ada", version: "0" }]);
  expect(seen).toHaveLength(2);
  expect(seen[1]).toMatchObject({ rows: [{ name: "Ada" }], loading: false, outdated: false });
});

test("a source that throws fails", () => {
  const onChange = vi.fn();
  createRecordRows({ query: broken }, onChange).ask(order, 1, 2);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ failed: true, loading: false }),
  );
});

test("does nothing after destroy", async () => {
  const { answer, asked, listeners, rows, seen } = setUp();
  rows.ask(order, 1, 2);
  expect(listeners.size).toBe(1);
  const count = seen.length;
  rows.destroy();
  expect(asked[0]!.signal.aborted).toBe(true);
  expect(listeners.size).toBe(0);
  await answer(0, pageOf(1, "a"));
  rows.ask(order, 2, 2);
  rows.retry();
  rows.refresh();
  expect(asked).toHaveLength(1);
  expect(seen).toHaveLength(count);
  expect(listeners.size).toBe(0);
});
