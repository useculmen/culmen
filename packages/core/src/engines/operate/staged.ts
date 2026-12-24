import { createChange } from "../../change.ts";
import { sameValue } from "../../same-value.ts";
import type { Actor } from "../runs/events.ts";

export interface ChangeCell {
  target: string;
  key: string;
}

export interface ProposedChange extends ChangeCell {
  label: string;
  before: unknown;
  after: unknown;
  by: Actor;
  batch?: string;
  version?: string;
}

export type ChangeProblem =
  | { status: "conflict"; current: unknown }
  | { status: "rejected"; message: string };

export interface StagedChange extends ChangeCell {
  id: string;
  label: string;
  before: unknown;
  after: unknown;
  by: Actor;
  batch?: string;
  at: number;
  status: "open" | "kept" | "undone";
  applied: boolean;
  covered: boolean;
  saving: boolean;
  problem?: ChangeProblem;
}

export interface ChangeWrite extends ChangeCell {
  value: unknown;
  expected: unknown;
  version?: string;
  reason: "keep" | "undo";
  by: Actor;
}

export type WriteResult =
  | { status: "saved"; version?: string }
  | { status: "conflict"; current: unknown; version?: string }
  | { status: "rejected"; message: string };

export type ChangeText = (value: unknown, change: StagedChange) => string | undefined;

export interface StagedChangesOptions {
  write: (writes: readonly ChangeWrite[]) => Promise<readonly WriteResult[]>;
  equal?: (a: unknown, b: unknown) => boolean;
  text?: ChangeText;
  now?: () => number;
}

export interface StagedChanges {
  stage: (changes: readonly ProposedChange[]) => readonly StagedChange[];
  record: (changes: readonly ProposedChange[]) => readonly StagedChange[];
  keep: (ids: readonly string[]) => Promise<readonly StagedChange[]>;
  undo: (ids: readonly string[]) => Promise<readonly StagedChange[]>;
  changes: () => readonly StagedChange[];
  waitingAt: (target: string, key: string) => StagedChange | undefined;
  text: ChangeText;
  clear: () => void;
  subscribe: (listener: (cells: readonly ChangeCell[]) => void) => () => void;
}

interface Entry extends Omit<StagedChange, "id" | "before" | "covered" | "saving"> {
  order: number;
  asked: number;
}

interface Writing {
  ids: ReadonlySet<string>;
  value: unknown;
  reason: ChangeWrite["reason"];
  since: number;
  lost: boolean;
}

interface Cell extends ChangeCell {
  base: unknown;
  version: string | undefined;
  entries: Entry[];
  turn: Promise<void>;
  writing?: Writing | undefined;
}

interface Job {
  cell: Cell;
  writing: Writing;
  write: ChangeWrite;
}

const attempts = 3;

const undoneBy = (): Actor => {
  const { source, agentId } = createChange("undo");
  return source === "agent"
    ? { kind: "agent", id: agentId ?? "agent" }
    : { kind: "person", id: "me" };
};

export const changedElsewhere: Actor = { kind: "app", id: "changed-elsewhere" };

const keyOf = (target: string, key: string) => JSON.stringify([target, key]);

const idOf = ({ order }: Entry) => `change-${order}`;

const isStanding = ({ status }: Entry) => status !== "undone";

const savedValue = ({ base, entries }: Pick<Cell, "base" | "entries">) => {
  const last = entries.findLast(({ applied }) => applied);
  return last ? last.after : base;
};

const shownValue = ({ base, entries }: Cell) => {
  const last = entries.findLast(isStanding);
  return last ? last.after : base;
};

const view = ({ base, entries }: Cell, entry: Entry): StagedChange => {
  const { order: _, asked, ...change } = entry;
  const index = entries.indexOf(entry);
  const previous = entries.slice(0, index).findLast(isStanding);
  return {
    ...change,
    id: idOf(entry),
    before: previous ? previous.after : base,
    covered: entries.slice(index + 1).some(({ status }) => status === "kept"),
    saving: asked > 0,
  };
};

const settled = (entries: readonly Entry[], { ids, reason }: Pick<Writing, "ids" | "reason">) =>
  entries.map((entry): Entry => {
    if (!ids.has(idOf(entry))) return entry;
    const { problem: _, ...rest } = entry;
    return reason === "keep"
      ? { ...rest, status: "kept", applied: true }
      : { ...rest, status: "undone", applied: false };
  });

const flag = ({ cell, writing: { ids, reason } }: Job, problem: ChangeProblem) => {
  cell.entries = cell.entries.map((entry) =>
    ids.has(idOf(entry)) && entry.applied === (reason === "undo") ? { ...entry, problem } : entry,
  );
};

const isOvertaken = ({ cell, writing: { since } }: Job) =>
  cell.entries.some(({ applied, order }) => applied && order > since);

export const isWaiting = ({ status, covered }: StagedChange) => status === "open" && !covered;

export function createStagedChanges({
  write,
  equal = sameValue,
  text = () => undefined,
  now = Date.now,
}: StagedChangesOptions): StagedChanges {
  const cells = new Map<string, Cell>();
  const listeners = new Set<(cells: readonly ChangeCell[]) => void>();
  let count = 0;

  const notify = (changed: readonly Cell[]) => {
    if (changed.length === 0) return;
    const at = changed.map(({ target, key }) => ({ target, key }));
    for (const listener of listeners) listener(at);
  };

  const create = (
    { target, key }: Cell,
    entry: Pick<Entry, "label" | "after" | "by" | "batch" | "status" | "applied">,
  ): Entry => {
    count += 1;
    return { ...entry, target, key, order: count, at: now(), asked: 0 };
  };

  const insertFound = (cell: Cell, label: string, value: unknown) => {
    const index = cell.entries.findLastIndex(({ applied }) => applied) + 1;
    const found = {
      label,
      after: value,
      by: changedElsewhere,
      status: "kept",
      applied: true,
    } as const;
    cell.entries.splice(index, 0, create(cell, found));
  };

  const cellFor = ({ target, key, before, version }: ProposedChange) => {
    const id = keyOf(target, key);
    const cell = cells.get(id) ?? {
      target,
      key,
      base: before,
      version,
      entries: [],
      turn: Promise.resolve(),
    };
    cells.set(id, cell);
    if (!cell.writing && !cell.entries.some(isStanding)) cell.base = before;
    return cell;
  };

  const continued = (
    cell: Cell,
    { by, batch }: ProposedChange,
    status: Entry["status"],
    applied: boolean,
  ) => {
    const last = cell.entries.findLast(isStanding);
    return last?.status === status &&
      (status === "open" || batch !== undefined) &&
      last.asked === 0 &&
      last.applied === applied &&
      last.batch === batch &&
      last.by.kind === by.kind &&
      last.by.id === by.id
      ? last
      : undefined;
  };

  const add = (change: ProposedChange, applied: boolean) => {
    const { label, before, after, by, batch, version } = change;
    const cell = cellFor(change);
    const { writing } = cell;
    if (writing && !equal(before, savedValue(cell)) && equal(before, writing.value))
      cell.entries = settled(cell.entries, writing);
    if (writing?.lost) cell.writing = undefined;
    const isCurrent = equal(before, savedValue(cell));
    if (applied && !isCurrent) insertFound(cell, label, before);
    if (version !== undefined && isCurrent) cell.version = version;
    const status = applied && by.kind !== "agent" ? "kept" : "open";
    const last = continued(cell, change, status, applied);
    if (last) cell.entries.splice(cell.entries.indexOf(last), 1);
    if (equal(after, shownValue(cell)) && (!applied || equal(after, savedValue(cell))))
      return undefined;
    const entry = create(cell, {
      label,
      after,
      by,
      status,
      applied,
      ...(batch !== undefined && { batch }),
    });
    cell.entries.push(entry);
    return view(cell, entry);
  };

  const addAll = (changes: readonly ProposedChange[], applied: boolean) => {
    const added = changes.flatMap((change) => add(change, applied) ?? []);
    const touched = new Set(changes.map(({ target, key }) => keyOf(target, key)));
    const changed = [...touched].map((id) => cells.get(id)!);
    for (const id of touched) if (cells.get(id)!.entries.length === 0) cells.delete(id);
    notify(changed);
    return added;
  };

  const isStale = (job: Job, result: WriteResult) =>
    result.status === "conflict" && !isOvertaken(job) && equal(result.current, job.write.expected);

  const finish = (job: Job, result: WriteResult) => {
    const { cell, writing, write: sent } = job;
    if (result.status === "rejected") {
      flag(job, result);
      return;
    }
    if (result.version !== undefined) cell.version = result.version;
    if (result.status === "saved" || equal(result.current, sent.value)) {
      cell.entries = settled(cell.entries, writing);
      return;
    }
    const { current } = result;
    const overtaken = isOvertaken(job);
    const isOutdated = !overtaken && !equal(current, sent.expected);
    if (isOutdated) {
      const { label } = cell.entries.find((entry) => writing.ids.has(idOf(entry)))!;
      insertFound(cell, label, current);
    }
    if (writing.reason === "undo" && (isOutdated || overtaken))
      cell.entries = settled(cell.entries, writing);
    else if (!overtaken) flag(job, { status: "conflict", current });
  };

  const send = async (jobs: readonly Job[]) => {
    let left = jobs;
    let tries = 0;
    while (left.length > 0) {
      const results = await write(left.map((job) => job.write));
      if (results.length !== left.length)
        throw new Error(`write() returned ${results.length} results for ${left.length} writes.`);
      tries = results.some(({ status }) => status === "saved") ? 0 : tries + 1;
      const again: Job[] = [];
      for (const [index, job] of left.entries()) {
        const result = results[index]!;
        if (isStale(job, result) && tries < attempts) {
          const { version } = result as Extract<WriteResult, { status: "conflict" }>;
          again.push({
            ...job,
            write: { ...job.write, ...(version !== undefined && { version }) },
          });
        } else {
          finish(job, result);
          job.cell.writing = undefined;
        }
      }
      left = again;
    }
  };

  const plan = (
    cell: Cell,
    asked: ReadonlySet<string>,
    reason: ChangeWrite["reason"],
    undoer: Actor,
  ) => {
    const { target, key, version } = cell;
    const ids = new Set(cell.entries.map(idOf).filter((id) => asked.has(id)));
    const entries = settled(cell.entries, { ids, reason });
    const expected = savedValue(cell);
    const value = savedValue({ base: cell.base, entries });
    const isSaved = equal(expected, value);
    const lost = isSaved ? cell.writing : undefined;
    if (isSaved && !lost) {
      cell.entries = entries;
      return [];
    }
    const writing: Writing = { ids, value, reason, since: count, lost: false };
    cell.writing = writing;
    const by = reason === "keep" ? entries.findLast(({ applied }) => applied)!.by : undoer;
    const sent = { target, key, value, expected: lost ? lost.value : expected, reason, by };
    return [{ cell, writing, write: version === undefined ? sent : { ...sent, version } }];
  };

  const latestFirst = (asked: ReadonlySet<string>, found: readonly Cell[]) => {
    const latest = ({ entries }: Cell) =>
      entries.findLast((entry) => asked.has(idOf(entry)))!.order;
    return found.toSorted((a, b) => latest(b) - latest(a));
  };

  const settle = async (ids: readonly string[], reason: ChangeWrite["reason"]) => {
    const undoer = undoneBy();
    const asked = new Set(ids);
    const isAsked = (entry: Entry) => asked.has(idOf(entry));
    const found = [...cells.values()].filter(({ entries }) => entries.some(isAsked));
    const mark = (by: number) => {
      for (const cell of found)
        cell.entries = cell.entries.map((entry) =>
          isAsked(entry) ? { ...entry, asked: entry.asked + by } : entry,
        );
    };
    const earlier = found.map(({ turn }) => turn);
    const { promise, resolve } = Promise.withResolvers<void>();
    for (const cell of found) cell.turn = promise;
    mark(1);
    let jobs: Job[] = [];
    try {
      notify(found);
      await Promise.all(earlier);
      const inOrder = reason === "undo" ? latestFirst(asked, found) : found;
      jobs = inOrder.flatMap((cell) => plan(cell, asked, reason, undoer));
      await send(jobs);
    } finally {
      mark(-1);
      for (const { cell, writing } of jobs) if (cell.writing === writing) writing.lost = true;
      void Promise.all(earlier).then(() => resolve());
      notify(found);
    }
    return found.flatMap((cell) => cell.entries.filter(isAsked).map((entry) => view(cell, entry)));
  };

  return {
    text,
    stage: (changes) => addAll(changes, false),
    record: (changes) => addAll(changes, true),
    keep: (ids) => settle(ids, "keep"),
    undo: (ids) => settle(ids, "undo"),
    changes: () =>
      [...cells.values()]
        .flatMap((cell) => cell.entries.map((entry) => ({ entry, cell })))
        .toSorted((a, b) => a.entry.order - b.entry.order)
        .map(({ entry, cell }) => view(cell, entry)),
    waitingAt: (target, key) => {
      const cell = cells.get(keyOf(target, key));
      const entry = cell?.entries.findLast(isStanding);
      return entry?.status === "open" ? view(cell!, entry) : undefined;
    },
    clear: () => {
      const cleared: Cell[] = [];
      for (const [id, cell] of cells) {
        if (cell.entries.some(({ asked }) => asked > 0)) continue;
        const last = cell.entries.findLastIndex(({ status }) => status === "kept");
        if (last >= 0) cell.base = cell.entries[last]!.after;
        cell.entries = cell.entries.slice(last + 1).filter(isStanding);
        if (cell.entries.length === 0) cells.delete(id);
        cleared.push(cell);
      }
      notify(cleared);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
