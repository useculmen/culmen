import { groupLines, plainLines, type GridLines } from "./lines.ts";
import type { GridPage, GridQuery, GridRow, RowSource } from "./source.ts";

export const blockSize = 100;

const keptAround = 10;

export type GridOrder = Pick<GridQuery, "filters" | "sorts" | "groupBy" | "collapsedGroups">;

export type GridBlocks<T> = ReadonlyMap<number, readonly GridRow<T>[]>;

export interface RowSpan {
  start: number;
  count: number;
}

export interface LoadedRows<T> {
  order: GridOrder;
  blocks: GridBlocks<T>;
  total: number | null;
  lines: GridLines;
}

const noLines = plainLines(0);

interface Request {
  controller: AbortController;
  changed: Set<string>;
}

export interface RowLoader<T> {
  loaded: () => LoadedRows<T>;
  loading: () => boolean;
  failure: () => { cause: unknown } | null;
  connect: () => () => void;
  setSpan: (span: RowSpan) => void;
  setOrder: (order: GridOrder, stay?: boolean) => void;
  retry: () => void;
  renew: () => void;
  changes: () => number;
  refresh: (ids: readonly string[], done: () => void) => void;
}

export const rowAt = <T>(blocks: GridBlocks<T>, index: number): GridRow<T> | undefined =>
  blocks.get(Math.floor(index / blockSize))?.[index % blockSize];

const placesOf = new WeakMap<object, ReadonlyMap<string, number>>();

export const indexOfRow = <T>(blocks: GridBlocks<T>, id: string): number | undefined => {
  const places =
    placesOf.get(blocks) ??
    new Map(
      [...blocks].flatMap(([block, rows]) =>
        rows.map((row, at): [string, number] => [row.id, block * blockSize + at]),
      ),
    );
  placesOf.set(blocks, places);
  return places.get(id);
};

const ask = <A>(
  question: () => A | Promise<A>,
  done: (answer: A) => void,
  fail: (cause: unknown) => void,
) => {
  let answer: A | Promise<A>;
  try {
    answer = question();
  } catch (cause) {
    fail(cause);
    return;
  }
  if (answer instanceof Promise) answer.then(done, fail);
  else done(answer);
};

export function createRowLoader<T>(
  source: RowSource<T>,
  order: GridOrder,
  onChange: () => void,
): RowLoader<T> {
  let loaded: LoadedRows<T> = { order, blocks: new Map(), total: null, lines: noLines };
  let coming: LoadedRows<T> | undefined;
  let stays = false;
  let span: RowSpan = { start: 0, count: 0 };
  let failure: { cause: unknown } | null = null;
  let connection: AbortController | undefined;
  let fresh = new Set<number>();
  let changes = 0;
  let pulling = false;
  let advancing = false;
  const waiting: (() => void)[] = [];
  const pending = new Map<number, Request>();
  const dirty = new Set<string>();

  const needed = () => {
    const { total } = coming ?? loaded;
    const start =
      coming && !stays ? 0 : Math.min(span.start, Math.max(0, (total ?? Infinity) - span.count));
    const end = Math.min(start + span.count, total ?? Infinity);
    const last = total === null ? Infinity : Math.max(0, Math.ceil(total / blockSize) - 1);
    const first = Math.min(last, Math.floor(start / blockSize));
    const least = coming || total !== null ? 1 : 0;
    return Array.from(
      { length: Math.max(least, Math.ceil(end / blockSize) - first) },
      (_, at) => first + at,
    );
  };

  const missing = () => needed().filter((block) => !fresh.has(block));

  const stopRequests = (keep: readonly number[] = []) => {
    for (const [block, { controller }] of pending) {
      if (keep.includes(block)) continue;
      pending.delete(block);
      controller.abort();
    }
  };

  const askAgain = () => {
    fresh = new Set();
    stopRequests();
  };

  const loadedIds = () =>
    new Set(
      [loaded, ...(coming ? [coming] : [])].flatMap(({ blocks }) =>
        [...blocks.values()].flatMap((rows) => rows.map(({ id }) => id)),
      ),
    );

  const take = (block: number, { changed }: Request, page: GridPage<T>) => {
    const into = coming ?? loaded;
    const last = Math.ceil(page.total / blockSize);
    const blocks = new Map(
      [...into.blocks].filter(([key]) => Math.abs(key - block) <= keptAround && key < last),
    );
    blocks.set(block, page.rows);
    fresh = new Set([...fresh].filter((key) => blocks.has(key))).add(block);
    const { groupBy, collapsedGroups = [] } = into.order;
    const lines =
      groupBy && page.groups ? groupLines(page.groups, collapsedGroups) : plainLines(page.total);
    const next = { ...into, blocks, total: page.total, lines };
    if (source.get) for (const { id } of page.rows) if (changed.has(id)) dirty.add(id);
    if (!coming) {
      loaded = next;
      return;
    }
    coming = next;
    if (missing().length > 0) return;
    loaded = next;
    coming = undefined;
    if (!stays) span = { ...span, start: 0 };
  };

  const request = (block: number) => {
    const entry: Request = { controller: new AbortController(), changed: new Set() };
    pending.set(block, entry);
    const settle = (apply: () => void) => {
      if (pending.get(block) !== entry) return;
      pending.delete(block);
      apply();
      advance();
    };
    ask(
      () =>
        source.query(
          { ...(coming ?? loaded).order, offset: block * blockSize, limit: blockSize },
          entry.controller.signal,
        ),
      (page) =>
        settle(() => {
          try {
            take(block, entry, page);
          } catch (cause) {
            failure = { cause };
          }
        }),
      (cause) =>
        settle(() => {
          failure = { cause };
          stopRequests();
        }),
    );
  };

  const patch = (ids: readonly string[], rows: readonly GridRow<T>[]) => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    const update = (into: LoadedRows<T>): LoadedRows<T> => ({
      ...into,
      blocks: new Map(
        [...into.blocks].map(([block, old]) => [
          block,
          old.some(({ id }) => byId.has(id)) ? old.map((row) => byId.get(row.id) ?? row) : old,
        ]),
      ),
    });
    loaded = update(loaded);
    if (coming) coming = update(coming);
    const known = loadedIds();
    if (ids.some((id) => !byId.has(id) && known.has(id))) askAgain();
  };

  const pull = (ids: readonly string[]) => {
    const { signal } = connection!;
    const settle = (apply: () => void) => {
      if (signal.aborted) return;
      pulling = false;
      apply();
      advance();
    };
    pulling = true;
    ask(
      () => source.get!(ids, signal),
      (rows) => settle(() => patch(ids, rows)),
      (cause) =>
        settle(() => {
          failure = { cause };
          askAgain();
        }),
    );
  };

  const askNext = () => {
    if (!connection || failure) return false;
    stopRequests(needed());
    const block = missing().find((entry) => !pending.has(entry));
    if (block !== undefined) {
      request(block);
      return true;
    }
    if (pulling || dirty.size === 0) return false;
    const known = loadedIds();
    const ids = [...dirty].filter((id) => known.has(id));
    dirty.clear();
    if (ids.length > 0) pull(ids);
    return ids.length > 0;
  };

  const finishWaiting = () => {
    for (const done of waiting.splice(0)) done();
  };

  const advance = () => {
    if (advancing) return;
    advancing = true;
    try {
      while (askNext());
    } finally {
      advancing = false;
    }
    onChange();
    if (!failure && !pulling && pending.size === 0) finishWaiting();
  };

  const change = (ids: readonly string[]) => {
    changes += 1;
    for (const { changed } of pending.values()) for (const id of ids) changed.add(id);
    if (source.get && ids.length > 0) for (const id of ids) dirty.add(id);
    else {
      failure = null;
      askAgain();
    }
    advance();
  };

  return {
    loaded: () => loaded,
    loading: () => !failure && (!connection || missing().length > 0),
    failure: () => failure,
    connect: () => {
      const controller = new AbortController();
      connection = controller;
      askAgain();
      const unsubscribe = source.subscribe?.(change);
      advance();
      return () => {
        unsubscribe?.();
        controller.abort();
        stopRequests();
        connection = undefined;
        pulling = false;
        finishWaiting();
      };
    },
    setSpan: (next) => {
      span = next;
      if (missing().length > 0 || pending.size > 0) advance();
    },
    setOrder: (next, stay = false) => {
      askAgain();
      failure = null;
      stays = stay && (coming === undefined || stays);
      coming = { order: next, blocks: new Map(), total: null, lines: noLines };
      advance();
    },
    retry: () => {
      failure = null;
      advance();
    },
    renew: () => {
      askAgain();
      advance();
    },
    changes: () => changes,
    refresh: (ids, done) => {
      waiting.push(done);
      change(ids);
    },
  };
}
