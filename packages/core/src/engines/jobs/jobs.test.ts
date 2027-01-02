import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { browserStore } from "../../browser-store.ts";
import { createOffers } from "../bridge/offers.ts";
import { translateGroup } from "../../translate.ts";
import {
  createJobList,
  describeEnded,
  describeSummary,
  isJobs,
  jobAmount,
  jobProgress,
  jobTexts,
  type Job,
  type JobContext,
} from "./index.ts";

const listening = new Set<unknown>();

beforeEach(() => {
  vi.useFakeTimers({ now: 1000 });
  vi.stubGlobal("addEventListener", (type: string, listener: unknown) => {
    if (type === "beforeunload") listening.add(listener);
  });
  vi.stubGlobal("removeEventListener", (_: string, listener: unknown) => {
    listening.delete(listener);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  listening.clear();
});

const later = <T = void>() => {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  let context: JobContext | undefined;
  return {
    work: (given: JobContext) => {
      context = given;
      return promise;
    },
    context: () => context!,
    resolve,
    reject,
  };
};

const settled = () => vi.advanceTimersByTimeAsync(0);

const memory = (text?: string) => {
  const items = new Map(text === undefined ? [] : [["jobs", text]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  });
  return {
    saved: () => JSON.parse(items.get("jobs") ?? "[]") as Job[],
    store: () =>
      browserStore<readonly Job[]>("jobs", { fallback: () => [], accept: Array.isArray }),
  };
};

const ended = (id: string, more: Partial<Job> = {}): Job => ({
  id,
  title: id,
  status: "done",
  startedAt: 1,
  endedAt: 2,
  ...more,
});

test("run follows its work to a result and returns what it made", async () => {
  const list = createJobList();
  const { work, context, resolve } = later<number>();
  const running = list.run({ title: "Export", unit: "rows", total: 10 }, work, {
    result: (rows) => ({ label: `${rows} rows`, href: "/orders.csv" }),
  });
  expect(list.read()).toMatchObject([
    { title: "Export", status: "running", startedAt: 1000, canCancel: true },
  ]);
  context().report({ done: 4 });
  expect(list.read()[0]).toMatchObject({ done: 4, total: 10 });
  expect(jobProgress(list.read()[0]!)).toBe(0.4);
  vi.setSystemTime(5000);
  resolve(10);
  await expect(running).resolves.toBe(10);
  expect(list.read()[0]).toEqual({
    id: list.read()[0]!.id,
    title: "Export",
    status: "done",
    done: 4,
    total: 10,
    unit: "rows",
    startedAt: 1000,
    endedAt: 5000,
    result: { label: "10 rows", href: "/orders.csv" },
  });
  context().report({ done: 9 });
  expect(list.read()[0]!.done).toBe(4);
});

test("a failure keeps its cause for the caller and shows only the app's words", async () => {
  const list = createJobList();
  const cause = new Error("row 4: ada@example.com");
  const plain = list.run({ title: "One" }, () => Promise.reject(cause));
  await expect(plain).rejects.toBe(cause);
  expect(list.read()[0]).toMatchObject({ status: "failed" });
  expect(list.read()[0]).not.toHaveProperty("error");
  expect(list.read()[0]).not.toHaveProperty("canRetry");
  await expect(
    list.run(
      { title: "Two" },
      () => {
        throw cause;
      },
      { error: () => "The server is down." },
    ),
  ).rejects.toBe(cause);
  expect(list.read()[0]).toMatchObject({ title: "Two", error: "The server is down." });
});

test("cancel aborts once, turns itself off and waits for the work to stop", async () => {
  const list = createJobList();
  const { work, context, reject } = later();
  const running = list.run({ id: "a", title: "Import" }, work);
  const onAbort = vi.fn();
  context().signal.addEventListener("abort", onAbort);
  list.cancel("a");
  list.cancel("a");
  expect(onAbort).toHaveBeenCalledOnce();
  expect(list.read()[0]).toMatchObject({ status: "running", canCancel: false });
  reject(context().signal.reason);
  await expect(running).rejects.toThrow();
  expect(list.read()[0]).toMatchObject({ status: "canceled" });
  expect(list.summary()).toEqual({ running: 0, failed: 0, unseen: 1 });
});

test("work that ends with an error of its own after a cancel is canceled, not failed", async () => {
  const list = createJobList();
  const { work, reject } = later();
  const running = list.run({ id: "a", title: "Import" }, work, { retry: true });
  list.cancel("a");
  reject(new Error("request stopped"));
  await expect(running).rejects.toThrow("request stopped");
  expect(list.read()[0]).toMatchObject({ status: "canceled" });
  expect(list.read()[0]).not.toHaveProperty("canRetry");
});

test("a late report from the first try does not move the second", async () => {
  const list = createJobList();
  const contexts: JobContext[] = [];
  const again = later();
  const run = list.run(
    { id: "a", title: "Import", total: 10 },
    (context) => {
      contexts.push(context);
      return contexts.length === 1 ? Promise.reject(new Error("offline")) : again.work(context);
    },
    { retry: true },
  );
  await expect(run).rejects.toThrow("offline");
  list.retry("a");
  contexts[1]!.report({ done: 2 });
  contexts[0]!.report({ done: 9 });
  expect(list.read()[0]!.done).toBe(2);
});

test("a cancel that nobody waits for is no unhandled error, also when the work throws at once", async () => {
  const onUnhandled = vi.fn();
  process.on("unhandledRejection", onUnhandled);
  vi.useRealTimers();
  try {
    const list = createJobList();
    const { work, context, reject } = later();
    void list.run({ id: "a", title: "Import" }, work);
    list.cancel("a");
    reject(context().signal.reason);
    void list.run({ title: "Now" }, () => {
      throw new DOMException("stop", "AbortError");
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(list.read().map(({ status }) => status)).toEqual(["canceled", "canceled"]);
    expect(onUnhandled).not.toHaveBeenCalled();
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});

test("work that ignores cancel and finishes is done, because it did happen", async () => {
  const list = createJobList();
  const { work, resolve } = later();
  const running = list.run({ id: "a", title: "Import" }, work);
  list.cancel("a");
  await settled();
  expect(list.read()[0]!.status).toBe("running");
  resolve();
  await running;
  expect(list.read()[0]!.status).toBe("done");
});

test("retry runs the same work again under the same id, only after a failure", async () => {
  const list = createJobList();
  const work = vi
    .fn<(context: JobContext) => Promise<string>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce("ok");
  await expect(list.run({ id: "a", title: "Import" }, work, { retry: true })).rejects.toThrow();
  expect(list.read()[0]).toMatchObject({ status: "failed", canRetry: true });
  list.retry("a");
  list.retry("a");
  expect(list.read()).toHaveLength(1);
  expect(list.read()[0]).toMatchObject({ status: "running", canCancel: true });
  expect(list.read()[0]).not.toHaveProperty("endedAt");
  await settled();
  expect(work).toHaveBeenCalledTimes(2);
  expect(work.mock.calls[1]![0].signal.aborted).toBe(false);
  expect(list.read()[0]).toMatchObject({ status: "done" });
  list.retry("a");
  expect(work).toHaveBeenCalledTimes(2);
});

test("a retry that fails again reports its cause and can be tried once more", async () => {
  const reportError = vi.fn();
  vi.stubGlobal("reportError", reportError);
  const list = createJobList();
  const cause = new Error("offline");
  await expect(
    list.run({ id: "a", title: "Import" }, () => Promise.reject(cause), { retry: true }),
  ).rejects.toBe(cause);
  list.retry("a");
  await settled();
  expect(reportError).toHaveBeenCalledExactlyOnceWith(cause);
  expect(list.read()[0]).toMatchObject({ status: "failed", canRetry: true });
});

test("an id that runs is refused and an ended one is replaced", async () => {
  const list = createJobList();
  const work = later();
  const first = list.run({ id: "a", title: "First" }, work.work);
  expect(() => list.add({ id: "a", title: "Second" })).toThrow('"a" already runs');
  work.resolve();
  await first;
  list.add({ id: "a", title: "Second" });
  expect(list.read().map(({ title }) => title)).toEqual(["Second"]);
});

test("a job the app drives itself hears a cancel and settles as canceled", () => {
  const list = createJobList();
  const upload = list.add({ id: "u", title: "Upload", canCancel: true, unit: "bytes" });
  upload.update({ status: "paused", description: "You are offline." });
  expect(list.read()[0]).toMatchObject({ status: "paused", description: "You are offline." });
  upload.update({ status: "running", description: undefined });
  expect(list.read()[0]).not.toHaveProperty("description");
  list.cancel("u");
  expect(upload.signal.aborted).toBe(true);
  upload.fail("The upload stopped.");
  expect(list.read()[0]).toMatchObject({ status: "canceled" });
  expect(list.read()[0]).not.toHaveProperty("error");
  upload.finish();
  expect(list.read()[0]!.status).toBe("canceled");
});

test("a job without a way to cancel ignores cancel", () => {
  const list = createJobList();
  const job = list.add({ id: "a", title: "Report" });
  list.cancel("a");
  expect(job.signal.aborted).toBe(false);
});

test("progress changes one job and leaves the others and the summary as they are", () => {
  const list = createJobList();
  list.add({ id: "a", title: "A" });
  const b = list.add({ id: "b", title: "B", total: 100 });
  const listener = vi.fn();
  list.subscribe(listener);
  const before = list.read();
  const summary = list.summary();
  for (let done = 1; done <= 60; done += 1) b.update({ done });
  expect(listener).toHaveBeenCalledTimes(60);
  expect(list.read()).not.toBe(before);
  expect(list.read().find(({ id }) => id === "a")).toBe(before.find(({ id }) => id === "a"));
  expect(list.summary()).toBe(summary);
  b.update({ done: 60 });
  expect(listener).toHaveBeenCalledTimes(60);
});

test("done never passes total or falls below zero", () => {
  const list = createJobList();
  const job = list.add({ title: "A", total: 100, done: -3 });
  expect(list.read()[0]!.done).toBe(0);
  job.update({ done: 140 });
  expect(list.read()[0]!.done).toBe(100);
  job.update({ total: 90 });
  expect(list.read()[0]).toMatchObject({ done: 90, total: 90 });
  job.update({ done: Number.NaN });
  expect(list.read()[0]!.done).toBe(0);
  job.update({ total: null, done: 5 });
  expect(jobProgress(list.read()[0]!)).toBeNull();
  expect(jobProgress({ done: 0, total: 0 })).toBeNull();
});

test("running jobs come first, then the ended ones, each newest first", () => {
  const list = createJobList();
  const add = (id: string, at: number) => {
    vi.setSystemTime(at);
    return list.add({ id, title: id });
  };
  const [a, b] = [add("a", 1), add("b", 2)];
  add("c", 3);
  add("d", 3);
  vi.setSystemTime(10);
  b.finish();
  a.fail();
  expect(list.read().map(({ id }) => id)).toEqual(["d", "c", "a", "b"]);
  expect(list.summary()).toEqual({ running: 2, failed: 1, unseen: 2 });
  list.markSeen();
  expect(list.summary()).toEqual({ running: 2, failed: 1, unseen: 0 });
});

test("two jobs that end in one tick are both told and both unseen", async () => {
  const list = createJobList();
  const [one, two] = [later(), later()];
  void list.run({ id: "a", title: "A" }, one.work);
  void list.run({ id: "b", title: "B" }, two.work);
  one.resolve();
  two.resolve();
  await settled();
  expect(list.read().map(({ status }) => status)).toEqual(["done", "done"]);
  expect(list.summary().unseen).toBe(2);
});

test("only ended jobs leave, and work goes on when nobody listens", async () => {
  const list = createJobList();
  const { work, context, resolve } = later();
  void list.run({ id: "a", title: "A" }, work);
  list.add({ id: "b", title: "B" }).finish();
  list.add({ id: "c", title: "C" }).fail();
  const listener = vi.fn();
  list.subscribe(listener)();
  list.dismiss("a");
  list.dismiss("b");
  expect(list.read().map(({ id }) => id)).toEqual(["a", "c"]);
  list.clearFinished();
  expect(list.read().map(({ id }) => id)).toEqual(["a"]);
  expect(context().signal.aborted).toBe(false);
  resolve();
  await settled();
  expect(list.read()[0]!.status).toBe("done");
  expect(listener).not.toHaveBeenCalled();
});

test("keeps the newest ended jobs up to the limit and never drops one that runs", () => {
  const list = createJobList({ most: 2 });
  list.add({ id: "runs", title: "Runs" });
  for (const id of ["a", "b", "c"]) {
    vi.advanceTimersByTime(1);
    list.add({ id, title: id }).finish();
  }
  expect(list.read().map(({ id }) => id)).toEqual(["runs", "c", "b"]);
});

test("holds the page exactly while a job that would be lost runs", () => {
  const list = createJobList();
  const kept = list.add({ title: "Kept", leaves: "kept" });
  const stop = list.guard();
  const stopOther = list.guard();
  expect(listening.size).toBe(0);
  const lost = list.add({ title: "Lost", leaves: "lost" });
  expect(listening.size).toBe(1);
  const event = new Event("beforeunload", { cancelable: true });
  for (const listener of listening) (listener as (event: Event) => void)(event);
  expect(event.defaultPrevented).toBe(true);
  stop();
  stop();
  expect(listening.size).toBe(1);
  lost.finish();
  expect(listening.size).toBe(0);
  kept.finish();
  list.add({ title: "Lost", leaves: "lost" });
  expect(listening.size).toBe(1);
  stopOther();
  expect(listening.size).toBe(0);
});

test("stores only ended jobs, without what a reload breaks, and reads them as seen", async () => {
  const { store, saved } = memory();
  const list = createJobList({ keep: store() });
  list.add({ id: "runs", title: "Runs" });
  list
    .add({ id: "a", title: "A", by: { kind: "person", id: "ada" } })
    .finish({ label: "File", href: "blob:https://example.com/1" });
  vi.advanceTimersByTime(1);
  list.add({ id: "b", title: "B" }).finish({ label: "Orders", href: "/orders" });
  vi.advanceTimersByTime(1);
  await list
    .run({ id: "c", title: "C" }, () => Promise.reject(new Error("x")), { retry: true })
    .catch(() => undefined);
  expect(saved().map(({ id }) => id)).toEqual(["c", "b", "a"]);
  expect(saved()[2]).not.toHaveProperty("result");
  expect(saved()[1]).toMatchObject({ result: { href: "/orders" } });
  expect(saved()[0]).not.toHaveProperty("canRetry");
  const next = createJobList({ keep: store() });
  expect(next.read().map(({ id }) => id)).toEqual(["c", "b", "a"]);
  expect(next.summary()).toEqual({ running: 0, failed: 1, unseen: 0 });
  next.dismiss("b");
  expect(saved().map(({ id }) => id)).toEqual(["c", "a"]);
});

test("a retry takes the failed job out of the store until it ends", async () => {
  const { store, saved } = memory();
  const list = createJobList({ keep: store() });
  const again = later();
  const work = vi
    .fn<(context: JobContext) => Promise<void>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockImplementationOnce(again.work);
  await list.run({ id: "a", title: "A" }, work, { retry: true }).catch(() => undefined);
  expect(saved()).toMatchObject([{ status: "failed" }]);
  list.retry("a");
  expect(saved()).toEqual([]);
  again.resolve();
  await settled();
  expect(saved()).toMatchObject([{ status: "done" }]);
});

test("a file that only this page can open is not kept", () => {
  const { store, saved } = memory();
  const list = createJobList({ keep: store() });
  list.add({ title: "A" }).finish({ label: "a.csv", href: "blob:x/1", download: "a.csv" });
  expect(saved()[0]).toMatchObject({ title: "A", status: "done" });
  expect(saved()[0]).not.toHaveProperty("result");
});

test("another list on the same store keeps what this one ended", () => {
  const { store, saved } = memory();
  const [one, two] = [createJobList({ keep: store() }), createJobList({ keep: store() })];
  one.add({ id: "a", title: "A" }).finish();
  vi.advanceTimersByTime(1);
  two.add({ id: "b", title: "B" }).finish();
  expect(saved().map(({ id }) => id)).toEqual(["b", "a"]);
});

test.each([
  ["broken JSON", "{not json", []],
  ["another shape", '{"a":1}', []],
  [
    "jobs with wrong parts",
    JSON.stringify([
      ended("good"),
      ended("runs", { status: "running" }),
      ended("link", { result: { label: "x", href: "javascript:alert(1)" } }),
      { ...ended("time"), endedAt: "yesterday" },
      { ...ended("who"), by: { kind: "robot", id: "x" } },
      null,
    ]),
    ["good"],
  ],
])("reads what it can from %s", (_, text, ids) => {
  const { store } = memory(text);
  const list = createJobList({ keep: store() });
  expect(list.read().map(({ id }) => id)).toEqual(ids);
  list.add({ title: "New" }).finish();
  expect(list.read()).toHaveLength(ids.length + 1);
});

test("isJobs takes only a whole list of ended jobs", () => {
  expect(isJobs([ended("a")])).toBe(true);
  expect(isJobs([ended("a"), ended("b", { status: "running" })])).toBe(false);
  expect(isJobs("a")).toBe(false);
});

test("follow shows the server's jobs, counts news and leaves its own alone", () => {
  const { store, saved } = memory();
  const list = createJobList({ keep: store() });
  list.add({ id: "own", title: "Own" });
  const running: Job = { id: "s1", title: "Server", status: "running", startedAt: 5 };
  list.follow([running, ended("old"), { ...running, id: "own", title: "Other" }]);
  expect(list.read().map(({ title }) => title)).toEqual(["Own", "Server", "old"]);
  expect(list.summary()).toEqual({ running: 2, failed: 0, unseen: 0 });
  const before = list.read();
  list.follow([{ ...running }, ended("old"), { ...running, id: "own" }]);
  expect(list.read()).toBe(before);
  list.follow([ended("s1"), ended("old"), ended("short")]);
  expect(list.summary().unseen).toBe(2);
  expect(saved()).toEqual([]);
  list.follow([ended("s1")]);
  expect(list.read().map(({ id }) => id)).toEqual(["own", "s1"]);
});

test("a dismissed server job stays away until it runs again", () => {
  const list = createJobList();
  list.follow([ended("s1")]);
  list.dismiss("s1");
  list.follow([ended("s1")]);
  expect(list.read()).toEqual([]);
  list.follow([{ id: "s1", title: "s1", status: "running", startedAt: 9 }]);
  expect(list.read()).toHaveLength(1);
});

test("cancel and retry of a server job ask the app once", () => {
  const onCancel = vi.fn();
  const onRetry = vi.fn();
  const list = createJobList({ onCancel, onRetry });
  list.follow([
    { id: "s1", title: "s1", status: "running", startedAt: 9, canCancel: true },
    ended("s2", { status: "failed", canRetry: true }),
  ]);
  list.cancel("s1");
  list.cancel("s1");
  list.retry("s2");
  list.retry("s2");
  expect(onCancel).toHaveBeenCalledExactlyOnceWith("s1");
  expect(onRetry).toHaveBeenCalledExactlyOnceWith("s2");
});

test("an agent only reads the jobs, also when two trays offer the same list", async () => {
  const offers = createOffers({ onWrite: () => undefined, onChange: () => undefined });
  const list = createJobList();
  list.add({
    id: "a",
    title: "Import",
    total: 4,
    done: 1,
    by: { kind: "person", id: "ada", name: "Ada" },
  });
  const [stop, stopOther] = [list.offer(offers), list.offer(offers)];
  const tools = () =>
    offers.tools({ kind: "agent", id: "x" }, () => Promise.resolve(), new AbortController().signal);
  expect(tools().map(({ name, effect }) => [name, effect])).toEqual([["readJobs", "read"]]);
  expect(await tools()[0]!.run({})).toEqual({
    ok: true,
    result: { jobs: [{ id: "a", title: "Import", status: "running", done: 1, total: 4 }] },
  });
  stop();
  stop();
  expect(tools()).toHaveLength(1);
  stopOther();
  expect(tools()).toHaveLength(0);
  list.offer(offers, { noun: "sales export" });
  expect(tools().map(({ name }) => name)).toEqual(["readSalesExport"]);
});

test("endings that come close together are told once, to one listener", async () => {
  const list = createJobList();
  const [first, second] = [vi.fn(), vi.fn()];
  const stop = list.tell(first);
  list.tell(second);
  const [one, two] = [later(), later()];
  void list.run({ id: "a", title: "A" }, one.work);
  void list.run({ id: "b", title: "B" }, two.work, { error: () => "Offline" }).catch(() => {});
  void list.run({ id: "c", title: "C" }, () => Promise.reject(new DOMException("", "AbortError")));
  one.resolve();
  two.reject(new Error("offline"));
  await vi.advanceTimersByTimeAsync(100);
  expect(first).toHaveBeenCalledOnce();
  expect(first.mock.calls[0]![0].map(({ id }: Job) => id)).toEqual(["a", "b"]);
  expect(second).not.toHaveBeenCalled();
  stop();
  list.add({ id: "d", title: "D" }).finish();
  await vi.advanceTimersByTimeAsync(100);
  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledOnce();
});

test("tells of a server job that ended, but not of those that came with the page", async () => {
  const list = createJobList();
  const told = vi.fn();
  list.tell(told);
  list.follow([ended("old"), { ...ended("s"), status: "running" }]);
  list.follow([ended("old"), ended("s"), ended("short")]);
  list.follow([ended("old"), ended("s"), ended("short")]);
  await vi.advanceTimersByTimeAsync(100);
  expect(told).toHaveBeenCalledOnce();
  expect(told.mock.calls[0]![0].map(({ id }: Job) => id)).toEqual(["s", "short"]);
});

test("a server job that is asked to stop stays so until the server says that it ended", () => {
  const list = createJobList({ onCancel: () => {} });
  const running: Job = { ...ended("s"), status: "running", canCancel: true };
  list.follow([running]);
  list.cancel("s");
  list.follow([{ ...running, done: 3 }]);
  expect(list.read()[0]).toMatchObject({ done: 3, canCancel: false, isCanceling: true });
  list.follow([ended("s", { status: "canceled" })]);
  expect(list.read()[0]).not.toHaveProperty("isCanceling");
});

test("says how far a job is in the unit it counts", () => {
  const t = translateGroup(jobTexts, "en-US");
  const amount = (job: Partial<Job>) => jobAmount(job, t, "en-US");
  expect(amount({})).toBeUndefined();
  expect(amount({ done: 340, total: 1200, unit: "rows" })).toBe("340 of 1,200 rows");
  expect(amount({ done: 1200, total: 1200, unit: "rows" })).toBe("1,200 rows");
  expect(amount({ done: 1, total: null, unit: "items" })).toBe("1 item");
  expect(amount({ done: 500_000, total: 2_000_000, unit: "bytes" })).toBe("500 kB of 2 MB");
  expect(amount({ done: 3, total: 10 })).toBe("3 of 10");
});

test("puts the counts in words, and one ending or several", () => {
  const t = translateGroup(jobTexts, "en-US");
  expect(describeSummary({ running: 0, failed: 0, unseen: 0 }, "Work", t)).toBe("Work");
  expect(describeSummary({ running: 2, failed: 1, unseen: 1 }, "Work", t, "en-US")).toBe(
    "Work: 2 running, 1 failed, 1 new",
  );
  expect(describeEnded([ended("A", { description: "3 of 4 rows." })], t)).toBe(
    "A is done. 3 of 4 rows.",
  );
  expect(describeEnded([ended("A", { status: "failed", error: "Offline" })], t)).toBe(
    "A failed. Offline",
  );
  expect(describeEnded([ended("A"), ended("B", { status: "failed" })], t)).toBe(
    "2 jobs ended. 1 failed",
  );
});
