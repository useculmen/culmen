import type { RunEvent } from "./events.ts";
import { createLedger, runEventKey } from "./ledger.ts";
import { logOn, type RunLog } from "./record.ts";
import { RunStoreError, stateFrom, type RunStore, type UnstoredEvent } from "./store.ts";

export const runConnections = ["live", "catching-up", "offline"] as const;

export type RunConnection = (typeof runConnections)[number];

export interface ConnectRunLogOptions {
  from?: "snapshot" | "start";
  now?: () => number;
  snapshotEvery?: number;
  retryAfter?: (attempt: number) => number;
  onConnection?: (connection: RunConnection) => void;
  onError?: (error: unknown, lost: readonly RunEvent[]) => void;
}

export interface ConnectedRunLog extends RunLog {
  connection: () => RunConnection;
  unsent: () => readonly RunEvent[];
  loadHistory: () => Promise<void>;
  close: () => Promise<void>;
}

const batchSize = 1000;

const longestWait = 30_000;

const waitLonger = (attempt: number) =>
  Math.min(longestWait, 500 * 2 ** attempt) * (0.5 + Math.random() / 2);

const isProblem = (error: unknown, problem: RunStoreError["problem"]) =>
  error instanceof RunStoreError && error.problem === problem;

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

const withoutSeq = (event: RunEvent): UnstoredEvent => {
  const { seq: _, ...unstored } = event;
  return unstored;
};

const tell = (call: () => void) => {
  try {
    call();
  } catch (error) {
    queueMicrotask(() => {
      throw error;
    });
  }
};

export function connectRunLog(
  store: RunStore,
  {
    from = "snapshot",
    now = Date.now,
    snapshotEvery = 500,
    retryAfter = waitLonger,
    onConnection,
    onError,
  }: ConnectRunLogOptions = {},
): ConnectedRunLog {
  const ledger = createLedger(snapshotEvery);
  const controller = new AbortController();
  const { signal } = controller;
  const stored = new Set<string>();
  const wakers = new Set<() => void>();
  const opened = Promise.withResolvers<void>();
  opened.promise.catch(() => undefined);
  let connection: RunConnection = "catching-up";
  let sending: Promise<void> | undefined;
  let mayUseSnapshot = from === "snapshot";
  let history: Promise<void> | undefined;

  const { log, notify } = logOn(ledger, now, () => queueMicrotask(send));

  const show = (added: readonly RunEvent[]) => {
    if (!signal.aborted) tell(() => notify(added));
  };

  const enter = (next: RunConnection) => {
    if (next === "live") opened.resolve();
    if (connection === next || signal.aborted) return;
    connection = next;
    tell(() => onConnection?.(next));
  };

  const wake = () => {
    for (const waker of wakers) waker();
  };

  const pause = (attempt: number) =>
    new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();
      const done = () => {
        clearTimeout(timer);
        wakers.delete(done);
        resolve();
      };
      const timer = setTimeout(done, retryAfter(attempt));
      wakers.add(done);
    });

  const unsent = () => ledger.waiting().filter((event) => !stored.has(runEventKey(event)));

  const forget = (events: readonly RunEvent[]) => {
    ledger.drop(new Set(events.map(runEventKey)));
    show([]);
  };

  const sendBatch = async (batch: readonly RunEvent[]): Promise<void> => {
    try {
      const positions = await store.append(batch.map(withoutSeq));
      if (positions.length !== batch.length || !positions.every(Number.isInteger))
        throw new Error("The run store did not give a position for each event.");
      const waiting = new Set(ledger.waiting().map(runEventKey));
      const left = batch
        .map((event, index) => ({ event, key: runEventKey(event), position: positions[index]! }))
        .filter(({ key }) => waiting.has(key));
      const past = left.filter(({ position }) => position <= ledger.confirmed());
      for (const { key, position } of left) if (position > ledger.confirmed()) stored.add(key);
      if (past.length > 0) forget(past.map(({ event }) => event));
      else if (left.length > 0) show([]);
    } catch (error) {
      if (!isProblem(error, "refused")) throw error;
      if (batch.length > 1) {
        for (const event of batch) await sendBatch([event]);
        return;
      }
      forget(batch);
      tell(() => onError?.(error, batch));
    }
  };

  const sendAll = async () => {
    let attempt = 0;
    for (;;) {
      const batch = unsent().slice(0, batchSize);
      if (batch.length === 0) return;
      try {
        await sendBatch(batch);
        attempt = 0;
      } catch (error) {
        const isClosed = signal.aborted;
        tell(() => onError?.(error, isClosed ? unsent() : []));
        if (isClosed) return;
        await pause(attempt);
        attempt += 1;
      }
    }
  };

  const send = () => (sending ??= sendAll().finally(() => (sending = undefined)));

  const open = async () => {
    const snapshot = mayUseSnapshot ? await store.snapshot?.(signal) : undefined;
    if (signal.aborted || !snapshot || snapshot.seq <= ledger.confirmed()) return;
    ledger.startFrom(stateFrom(snapshot));
    stored.clear();
    show([]);
    void send();
  };

  const follow = async () => {
    let attempt = 0;
    let isOpen = false;
    while (!signal.aborted) {
      let isAnswered = false;
      try {
        if (!isOpen) await open();
        isOpen = true;
        for await (const { events, end } of store.read(ledger.confirmed(), signal)) {
          if (signal.aborted) return;
          const added = ledger.receive(events);
          const isNews = events.filter((event) => !stored.delete(runEventKey(event))).length > 0;
          if (added.length > 0 || isNews) show(added);
          isAnswered = true;
          attempt = 0;
          const isBehind = ledger.confirmed() < end;
          enter(isBehind ? "catching-up" : "live");
          if (isBehind) await nextTask();
        }
        if (!isAnswered) enter("offline");
      } catch (error) {
        if (signal.aborted) return;
        if (isProblem(error, "gone")) {
          mayUseSnapshot = true;
          isOpen = false;
        }
        enter("offline");
        tell(() => onError?.(error, []));
      }
      await pause(attempt);
      attempt += 1;
    }
  };

  const wakeWhenShown = () => {
    if (document.visibilityState === "visible") wake();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("online", wake, { signal });
    document.addEventListener("visibilitychange", wakeWhenShown, { signal });
  }
  void follow();

  const readHistory = async (): Promise<void> => {
    await opened.promise;
    if (ledger.start() === 0) return;
    const past = ledger.readHistory();
    const reading = new AbortController();
    let isWhole = false;
    try {
      for await (const { events } of store.read(0, AbortSignal.any([signal, reading.signal]))) {
        isWhole = past.add(events);
        if (isWhole) break;
        await nextTask();
      }
    } finally {
      reading.abort();
    }
    signal.throwIfAborted();
    if (!isWhole) throw new Error("The run store ended before it gave the whole history.");
    if (!past.finish()) return readHistory();
    show([]);
  };

  return {
    ...log,
    connection: () => connection,
    unsent,
    loadHistory: () => (history ??= readHistory().finally(() => (history = undefined))),
    close: async () => {
      controller.abort();
      opened.reject(signal.reason);
      wake();
      await send();
    },
  };
}
