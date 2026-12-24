import { expect, test, vi } from "vitest";
import { createMemoryRunStore } from "../../adapters/memory-run-store.ts";
import {
  connectRunLog,
  createRunLog,
  createRunReplay,
  openRequests,
  RunStoreError,
  whileOnlyWriter,
  type Actor,
  type Answer,
  type ConnectRunLogOptions,
  type ReportedEvent,
  type RunConnection,
  type RunLog,
  type RunStore,
} from "./index.ts";

const ada: Actor = { kind: "person", id: "ada" };
const ben: Actor = { kind: "person", id: "ben" };

const start = {
  id: "start",
  runId: "r",
  at: 1,
  type: "run.started",
  agentId: "writer",
  title: "Write",
} as const;

const message = {
  id: "message",
  runId: "r",
  at: 1,
  type: "message",
  change: {
    type: "message",
    message: {
      id: "m",
      from: "assistant",
      parts: [{ type: "text", id: "t", text: "", streaming: true }],
    },
  },
} as const satisfies ReportedEvent;

const word = (index: number): ReportedEvent => ({
  id: `word-${index}`,
  runId: "r",
  at: 2 + index,
  type: "message",
  change: { type: "delta", messageId: "m", partId: "t", delta: `${index} ` },
});

const ask: ReportedEvent = {
  id: "ask",
  runId: "r",
  at: 2,
  type: "request",
  request: { kind: "approval", id: "q", title: "Send it", effect: "consequential" },
};

const answer = (log: RunLog, by: Actor, decision: "approve" | "deny") =>
  log.decide(by, {
    runId: "r",
    at: 5,
    type: "request.closed",
    requestId: "q",
    how: "answered",
    answer: { kind: "approval", decision } satisfies Answer,
  });

const recorded = (words: number) => {
  const log = createRunLog();
  for (const event of [start, message, ask]) log.report(event);
  for (let index = 0; index < words; index += 1) log.report(word(index));
  return log;
};

const connect = (store: RunStore, options: ConnectRunLogOptions = {}) =>
  connectRunLog(store, { retryAfter: () => 0, now: () => 5, ...options });

const isLive = (...logs: { connection: () => RunConnection }[]) =>
  vi.waitFor(() => expect(logs.map((log) => log.connection())).toEqual(logs.map(() => "live")));

const textOf = (log: RunLog) => {
  const part = log.state().runs.get("r")!.messages[0]!.parts[0]!;
  return part.type === "text" ? part.text : undefined;
};

const breakable = (store: RunStore) => {
  let isDown = false;
  let lose: (() => void) | undefined;
  const check = () => {
    if (isDown) throw new TypeError("Failed to fetch");
  };
  const broken: RunStore = {
    ...store,
    async *read(from, signal) {
      check();
      const line = new AbortController();
      lose = () => line.abort();
      yield* store.read(from, AbortSignal.any([signal, line.signal]));
      check();
    },
    append: async (events) => {
      check();
      return store.append(events);
    },
  };
  return {
    store: broken,
    down: () => {
      isDown = true;
      lose?.();
    },
    up: () => (isDown = false),
  };
};

test("opens from a snapshot and the events after it, in the state of the live log", async () => {
  const live = recorded(1200);
  const store = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const read = vi.spyOn(store, "read");
  const log = connect(store);
  await isLive(log);
  expect(read.mock.calls[0]![0]).toBe(1000);
  expect(log.state()).toEqual(live.state());
  expect(log.events()).toHaveLength(203);
  log.close();
});

test("loads the history before the snapshot when it is asked for", async () => {
  const live = recorded(1200);
  const store = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const log = connect(store, { snapshotEvery: 70 });
  await isLive(log);
  const replay = createRunReplay(log);
  expect(replay.range()).toEqual({ start: 999, end: 1201 });
  await Promise.all([log.loadHistory(), log.loadHistory()]);
  expect(log.events()).toEqual(live.events());
  expect(replay.range()).toEqual({ start: 1, end: 1201 });
  for (const seq of [0, 1, 69, 70, 71, 999, 1000, 1001, 1203])
    expect(log.stateAt(seq)).toEqual(live.stateAt(seq));
  log.report(word(1200));
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(textOf(log)).toBe(`${textOf(live)}1200 `);
  log.close();
});

test("shows what this device adds at once, and other devices get it", async () => {
  const store = createMemoryRunStore();
  const [writer, reader] = [connect(store), connect(store)];
  await isLive(writer, reader);
  for (const event of [start, message, word(0), word(1)]) writer.report(event);
  expect(textOf(writer)).toBe("0 1 ");
  expect(writer.unsent()).toHaveLength(4);
  await vi.waitFor(() => expect(reader.state()).toEqual(writer.state()));
  await vi.waitFor(() => expect(writer.unsent()).toEqual([]));
  expect(textOf(reader)).toBe("0 1 ");
  writer.close();
  reader.close();
});

test("keeps one answer when two devices answer the same request", async () => {
  const store = createMemoryRunStore({ events: recorded(0).events() });
  const [first, second] = [connect(store), connect(store)];
  await isLive(first, second);
  answer(first, ada, "approve");
  answer(second, ben, "deny");
  expect(second.state().runs.get("r")!.requests[0]!.closed).toMatchObject({ by: ben });
  await vi.waitFor(() => expect(second.state()).toEqual(first.state()));
  await vi.waitFor(() => expect(second.unsent()).toEqual([]));
  for (const log of [first, second]) {
    expect(log.events().filter(({ type }) => type === "request.closed")).toHaveLength(1);
    expect(log.state().runs.get("r")!.requests[0]!.closed).toMatchObject({
      by: ada,
      answer: { decision: "approve" },
    });
    log.close();
  }
});

test("puts an event of another device before those that wait to be sent", async () => {
  const line = breakable(createMemoryRunStore({ events: recorded(1).events() }));
  const log = connect(line.store);
  await isLive(log);
  line.down();
  await vi.waitFor(() => expect(log.connection()).toBe("offline"));
  log.report(word(2));
  expect(textOf(log)).toBe("0 2 ");
  expect(log.state().runs.get("r")!.status).toBe("running");
  line.up();
  const other = connect(line.store, { from: "start" });
  other.report(word(1));
  await vi.waitFor(() => expect(other.events()).toHaveLength(6));
  await vi.waitFor(() => expect(log.state()).toEqual(other.state()));
  await isLive(log);
  expect(log.unsent()).toEqual([]);
  expect(log.events().map(({ seq }) => seq)).toEqual([1, 2, 3, 4, 5, 6]);
  log.close();
  other.close();
});

test("follows on from its last position after a lost connection", async () => {
  const line = breakable(createMemoryRunStore({ events: recorded(3).events() }));
  const read = vi.spyOn(line.store, "read");
  const seen: RunConnection[] = [];
  const onError = vi.fn();
  const log = connect(line.store, { onConnection: (now) => seen.push(now), onError });
  await isLive(log);
  line.down();
  await vi.waitFor(() => expect(log.connection()).toBe("offline"));
  expect(answer(log, ada, "approve")).toBeDefined();
  expect(openRequests(log.state(), 5)).toEqual([]);
  expect(log.unsent()).toHaveLength(1);
  line.up();
  await isLive(log);
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(read.mock.calls.at(-1)![0]).toBe(6);
  expect(seen).toEqual(["live", "offline", "live"]);
  expect(onError).toHaveBeenCalledWith(expect.any(TypeError), []);
  log.close();
});

test("takes back only the event that the store refuses", async () => {
  const memory = createMemoryRunStore({ events: recorded(0).events() });
  const onError = vi.fn();
  const log = connect(
    {
      ...memory,
      append: async (events) => {
        if (events.some(({ type }) => type === "request.closed"))
          throw new RunStoreError("refused", "Only the owner can approve.");
        return memory.append(events);
      },
    },
    { onError },
  );
  await isLive(log);
  log.report(word(0));
  const refused = answer(log, ada, "approve")!;
  log.report(word(1));
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(onError.mock.calls).toEqual([
    [
      expect.objectContaining({ problem: "refused" }),
      [expect.objectContaining({ id: refused.id })],
    ],
  ]);
  expect(openRequests(log.state(), 5)).toHaveLength(1);
  await vi.waitFor(() => expect(textOf(log)).toBe("0 1 "));
  log.close();
});

test("opens a snapshot when the store no longer has the events after its position", async () => {
  const live = recorded(600);
  const memory = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const log = connect(
    {
      ...memory,
      async *read(from, signal) {
        if (from < 500) throw new RunStoreError("gone", "Those events are gone.");
        yield* memory.read(from, signal);
      },
    },
    { from: "start" },
  );
  log.report(word(600));
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(textOf(log)).toBe(`${textOf(live)}600 `);
  log.close();
});

test("drops an event that the store had before the snapshot", async () => {
  const live = recorded(600);
  const store = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const log = connect(store);
  await isLive(log);
  log.report(word(3));
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(log.state()).toEqual(live.state());
  log.close();
});

test("reads again when the store skips an event", async () => {
  const live = recorded(4);
  const memory = createMemoryRunStore({ events: live.events() });
  let reads = 0;
  const onError = vi.fn();
  const log = connect(
    {
      ...memory,
      async *read(from, signal) {
        reads += 1;
        if (reads === 1) yield { events: live.events().toSpliced(3, 1), end: 7 };
        yield* memory.read(from, signal);
      },
    },
    { onError },
  );
  await isLive(log);
  expect(onError).toHaveBeenCalledOnce();
  expect(log.state()).toEqual(live.state());
  log.close();
});

test("says offline when the store ends each read without a page", async () => {
  const log = connect({ ...createMemoryRunStore(), async *read() {} });
  await vi.waitFor(() => expect(log.connection()).toBe("offline"));
  log.close();
});

test("lets the next tab write when the writer stops", async () => {
  const [first, second, third] = [1, 2, 3].map(() => new AbortController());
  const writers: string[] = [];
  const write = (name: string) => (signal: AbortSignal) => {
    writers.push(name);
    return new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
  };
  const tabs = [
    whileOnlyWriter("run", write("first"), first!.signal),
    whileOnlyWriter("run", write("second"), second!.signal),
    whileOnlyWriter("run", write("third"), third!.signal),
  ];
  await vi.waitFor(() => expect(writers).toEqual(["first"]));
  second!.abort();
  first!.abort();
  await vi.waitFor(() => expect(writers).toEqual(["first", "third"]));
  third!.abort();
  await Promise.all(tabs);
});

test("loads the history when it is asked for before the log has opened", async () => {
  const live = recorded(600);
  const log = connect(createMemoryRunStore({ events: live.events(), snapshotEvery: 500 }));
  await log.loadHistory();
  expect(log.events()).toEqual(live.events());
  void log.close();
});

test("refuses a history that misses an event", async () => {
  const live = recorded(600);
  const memory = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const log = connect({
    ...memory,
    async *read(from, signal) {
      if (from === 0) yield { events: live.events().toSpliced(3, 1), end: 603 };
      else yield* memory.read(from, signal);
    },
  });
  await expect(log.loadHistory()).rejects.toThrow("skipped");
  expect(log.state()).toEqual(live.state());
  void log.close();
});

test("sends an answer that was given just before the log is closed", async () => {
  const store = createMemoryRunStore({ events: recorded(0).events() });
  const log = connect(store);
  await isLive(log);
  answer(log, ada, "approve");
  await log.close();
  const other = connect(store);
  await isLive(other);
  expect(openRequests(other.state(), 5)).toEqual([]);
  void other.close();
});

test("tells which events are lost when a closed log cannot send them", async () => {
  const line = breakable(createMemoryRunStore({ events: recorded(0).events() }));
  const onError = vi.fn();
  const listener = vi.fn();
  const log = connect(line.store, { onError });
  await isLive(log);
  line.down();
  const given = answer(log, ada, "approve")!;
  log.subscribe(listener);
  await log.close();
  expect(onError).toHaveBeenLastCalledWith(expect.any(TypeError), [
    expect.objectContaining({ id: given.id }),
  ]);
  expect(listener).not.toHaveBeenCalled();
});

test("reports an event again that the history already holds without doubling it", async () => {
  const live = recorded(600);
  const memory = createMemoryRunStore({ events: live.events(), snapshotEvery: 500 });
  const slow = Promise.withResolvers<void>();
  const log = connect({
    ...memory,
    append: async (events) => {
      await slow.promise;
      return memory.append(events);
    },
  });
  await isLive(log);
  log.report(word(3));
  await log.loadHistory();
  slow.resolve();
  await vi.waitFor(() => expect(log.unsent()).toEqual([]));
  expect(log.report(word(3))).toBeUndefined();
  expect(log.state()).toEqual(live.state());
  void log.close();
});

test("waits before it asks again when the store gives no positions", async () => {
  const memory = createMemoryRunStore();
  const append = vi.fn(async () => []);
  const log = connect({ ...memory, append }, { retryAfter: () => 60_000 });
  log.report(start);
  await vi.waitFor(() => expect(append).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(append).toHaveBeenCalledOnce();
  void log.close();
});

test("tells listeners when an event is stored", async () => {
  const log = connect(createMemoryRunStore());
  await isLive(log);
  const unsent: number[] = [];
  log.subscribe(() => unsent.push(log.unsent().length));
  log.report(start);
  await vi.waitFor(() => expect(unsent.at(-1)).toBe(0));
  expect(unsent[0]).toBe(1);
  void log.close();
});
