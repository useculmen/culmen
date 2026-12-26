import { expect, test, vi } from "vitest";
import {
  createRecordRuns,
  recordView,
  type RecordAction,
  type RecordFailure,
  type RecordRun,
} from "./index.ts";

const request = { allRows: false, view: recordView([]) };
const ids = ["a", "b", "c", "d", "e"];

const broken = () => {
  throw new Error("Broken");
};

const setUp = (batch?: number) => {
  const seen: (RecordRun | null)[] = [];
  const calls: { ids: readonly string[]; signal: AbortSignal; allRows: boolean }[] = [];
  const answers: PromiseWithResolvers<readonly RecordFailure[] | void>[] = [];
  const action: RecordAction = {
    id: "archive",
    label: "Archive",
    ...(batch !== undefined && { batch }),
    run: (part, { signal, allRows }) => {
      calls.push({ ids: part, signal, allRows });
      answers.push(Promise.withResolvers());
      return answers.at(-1)!.promise;
    },
  };
  const runs = createRecordRuns((run) => seen.push(run));
  const settled = (count: number) => vi.waitFor(() => expect(seen).toHaveLength(count));
  return { action, answers, calls, runs, seen, settled };
};

test("an action without batch gets all ids at once, each once", async () => {
  const { action, answers, calls, runs, settled } = setUp();
  expect(runs.state()).toBeNull();
  expect(runs.start(action, ["a", "b", "a"], request)).toBe(true);
  expect(calls.map((call) => call.ids)).toEqual([["a", "b"]]);
  expect(runs.state()).toEqual({
    action: "archive",
    status: "running",
    total: 2,
    done: 0,
    failures: [],
    notChanged: 0,
  });
  answers[0]!.resolve();
  await settled(2);
  expect(runs.state()).toMatchObject({ status: "done", done: 2, notChanged: 0 });
});

test("an action with batch runs one part after the other and keeps every failure", async () => {
  const { action, answers, calls, runs, seen, settled } = setUp(2);
  runs.start(action, ids, request);
  expect(calls).toHaveLength(1);
  const locked = { id: "b", message: "Locked" };
  answers[0]!.resolve([locked]);
  await settled(2);
  answers[1]!.reject(new Error("Offline"));
  await settled(3);
  answers[2]!.resolve();
  await settled(4);
  expect(calls.map((call) => call.ids)).toEqual([["a", "b"], ["c", "d"], ["e"]]);
  expect(seen.map((run) => [run?.status, run?.done])).toEqual([
    ["running", 0],
    ["running", 2],
    ["running", 4],
    ["failed", 5],
  ]);
  expect(runs.state()?.failures).toEqual([
    locked,
    { id: "c", message: "Offline" },
    { id: "d", message: "Offline" },
  ]);
});

test("cancel stops at once, tells the action, and keeps what finished parts said", async () => {
  const { action, answers, calls, runs, seen, settled } = setUp(2);
  runs.start(action, ids, request);
  const locked = { id: "a", message: "Locked" };
  answers[0]!.resolve([locked]);
  await settled(2);
  runs.cancel();
  expect(calls[1]!.signal.aborted).toBe(true);
  const stopped = { status: "canceled", done: 2, total: 5, failures: [locked] };
  expect(runs.state()).toMatchObject(stopped);
  answers[1]!.resolve();
  await new Promise((resolve) => setTimeout(resolve));
  expect(calls).toHaveLength(2);
  expect(seen).toHaveLength(3);
  runs.cancel();
  expect(seen).toHaveLength(3);
});

test("a run that is canceled as it starts runs nothing", () => {
  const run = vi.fn(async () => {});
  const runs = createRecordRuns((now) => now?.status === "running" && runs.cancel());
  runs.start({ id: "archive", run }, ids, request);
  expect(run).not.toHaveBeenCalled();
  expect(runs.state()?.status).toBe("canceled");
});

test("a second run waits for its turn: it is refused while one runs, not after a cancel", async () => {
  const { action, answers, calls, runs, settled } = setUp();
  runs.start(action, ["a"], request);
  expect(runs.start(action, ["b"], request)).toBe(false);
  runs.dismiss();
  expect(runs.state()?.status).toBe("running");
  runs.cancel();
  expect(runs.start(action, ["b"], request)).toBe(true);
  answers[0]!.reject(new Error("Aborted"));
  answers[1]!.resolve();
  await settled(4);
  expect(calls).toHaveLength(2);
  expect(runs.state()).toMatchObject({ status: "done", failures: [] });
  runs.dismiss();
  expect(runs.state()).toBeNull();
});

test("an action on all rows runs once and counts the rows the app names", async () => {
  const { action, answers, calls, runs, settled } = setUp(2);
  runs.start(action, ids, { ...request, allRows: true, total: 900 });
  expect(calls).toMatchObject([{ ids, allRows: true }]);
  expect(runs.state()).toMatchObject({ total: 900, done: 0 });
  answers[0]!.resolve();
  await settled(2);
  expect(runs.state()).toMatchObject({ status: "done", done: 900 });
});

test("counts a row that failed twice once, and every row when an action on all of them throws", async () => {
  const { action, answers, runs, settled } = setUp();
  const locked = { id: "a", message: "Locked" };
  runs.start(action, ids, { ...request, allRows: true, total: 900 });
  answers[0]!.resolve([locked, locked]);
  await settled(2);
  expect(runs.state()).toMatchObject({ status: "failed", notChanged: 1 });
  runs.start(action, ids, { ...request, allRows: true, total: 900 });
  answers[1]!.reject(new Error("Offline"));
  await settled(4);
  expect(runs.state()).toMatchObject({ status: "failed", notChanged: 900 });
});

test("an action on all rows that throws has failed, also without an id to blame", async () => {
  const { action, answers, runs, settled } = setUp();
  expect(runs.start(action, [], request)).toBe(false);
  runs.start(action, [], { ...request, allRows: true });
  answers[0]!.reject(new Error("Offline"));
  await settled(2);
  expect(runs.state()).toMatchObject({ status: "failed", failures: [] });
});

test("an action that throws before it returns a promise fails its rows", async () => {
  const runs = createRecordRuns(() => {});
  runs.start({ id: "archive", run: broken }, ["a"], request);
  await vi.waitFor(() => expect(runs.state()?.status).toBe("failed"));
  expect(runs.state()?.failures).toEqual([{ id: "a", message: "Broken" }]);
});
