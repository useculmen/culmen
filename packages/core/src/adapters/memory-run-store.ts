import {
  applyRunEvent,
  noRuns,
  runEventKey,
  snapshotOf,
  type RunEvent,
  type RunSnapshot,
  type RunStore,
} from "../engines/runs/index.ts";

export interface MemoryRunStoreOptions {
  events?: readonly RunEvent[];
  snapshotEvery?: number;
  pageSize?: number;
}

export function createMemoryRunStore({
  events: saved = [],
  snapshotEvery = 500,
  pageSize = 1000,
}: MemoryRunStoreOptions = {}): Required<RunStore> {
  const events: RunEvent[] = [];
  const positions = new Map<string, number>();
  const readers = new Set<() => void>();
  let state = noRuns;
  let snapshot: RunSnapshot | undefined;

  const add = (event: RunEvent) => {
    events.push(event);
    positions.set(runEventKey(event), event.seq);
    state = applyRunEvent(state, event);
    if (events.length % snapshotEvery === 0) snapshot = snapshotOf(state);
  };
  for (const event of saved) add(event);

  const nextEvent = (signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      const done = () => {
        readers.delete(done);
        signal.removeEventListener("abort", done);
        resolve();
      };
      readers.add(done);
      signal.addEventListener("abort", done);
    });

  return {
    async *read(from, signal) {
      let position = from;
      while (!signal.aborted) {
        const page = events.slice(position, position + pageSize);
        position += page.length;
        yield { events: page, end: events.length };
        if (position >= events.length && !signal.aborted) await nextEvent(signal);
      }
    },
    append: async (given) => {
      const placed = given.map((event) => {
        const key = runEventKey(event);
        if (!positions.has(key))
          add({ ...structuredClone(event), seq: events.length + 1 } as RunEvent);
        return positions.get(key)!;
      });
      for (const reader of readers) reader();
      return placed;
    },
    snapshot: async () => snapshot,
  };
}
