import type { BrowserStore } from "../../browser-store.ts";
import { keepEqual } from "../../keep-equal.ts";
import { createNewIds } from "../../new-ids.ts";
import type { Operator } from "../bridge/operator.ts";
import { jobActions } from "./agent.ts";
import {
  isActiveJob,
  jobToSave,
  savedJobs,
  tidyJob,
  type Job,
  type JobResult,
  type JobStatus,
} from "./job.ts";

export interface NewJob extends Pick<
  Job,
  "title" | "description" | "done" | "total" | "unit" | "by" | "canCancel" | "leaves"
> {
  id?: string;
  status?: Extract<JobStatus, "pending" | "running" | "paused">;
}

export type JobChange = {
  [Name in "title" | "description" | "done" | "total" | "unit"]?: Job[Name] | undefined;
} & { status?: NonNullable<NewJob["status"]> };

export interface JobHandle {
  id: string;
  signal: AbortSignal;
  update: (change: JobChange) => void;
  finish: (result?: JobResult) => void;
  fail: (error?: string) => void;
}

export interface JobContext {
  signal: AbortSignal;
  report: (change: JobChange) => void;
}

export interface JobRunOptions<T> {
  result?: (value: T) => JobResult | undefined;
  error?: (cause: unknown) => string | undefined;
  retry?: boolean;
}

export interface JobSummary {
  running: number;
  failed: number;
  unseen: number;
}

export interface JobListOptions {
  keep?: BrowserStore<readonly Job[]>;
  most?: number;
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
}

export interface JobList {
  read: () => readonly Job[];
  subscribe: (listener: () => void) => () => void;
  summary: () => JobSummary;
  tell: (listener: (ended: readonly Job[]) => void) => () => void;
  add: (job: NewJob) => JobHandle;
  run: <T>(
    job: NewJob,
    work: (context: JobContext) => Promise<T> | T,
    options?: JobRunOptions<T>,
  ) => Promise<T>;
  follow: (jobs: readonly Job[]) => void;
  cancel: (id: string) => void;
  retry: (id: string) => void;
  dismiss: (id: string) => void;
  clearFinished: () => void;
  markSeen: () => void;
  guard: () => () => void;
  offer: (operator: Pick<Operator, "offer">, about?: { noun?: string }) => () => void;
}

interface Entry {
  job: Job;
  from: "own" | "kept" | "followed";
  rank: number;
  isSeen: boolean;
  stop?: AbortController;
  again?: () => Promise<unknown>;
}

const changed = (job: Job, change: { [Name in keyof Job]?: Job[Name] | undefined }): Job =>
  keepEqual(
    job,
    tidyJob(
      Object.fromEntries(
        Object.entries({ ...job, ...change }).filter(([, value]) => value !== undefined),
      ) as unknown as Job,
    ),
  );

const isAbort = (cause: unknown) =>
  typeof cause === "object" && cause !== null && "name" in cause && cause.name === "AbortError";

const inOrder = (a: Entry, b: Entry) =>
  Number(isActiveJob(b.job)) - Number(isActiveJob(a.job)) ||
  (b.job.endedAt ?? b.job.startedAt) - (a.job.endedAt ?? a.job.startedAt) ||
  b.rank - a.rank;

const gathering = 50;

const holdPage = (event: Event) => event.preventDefault();

export function createJobList({
  keep,
  most = 50,
  onCancel,
  onRetry,
}: JobListOptions = {}): JobList {
  const newId = createNewIds();
  const entries = new Map<string, Entry>();
  const hidden = new Set<string>();
  const listeners = new Set<() => void>();
  const tellers = new Set<{ tell: (ended: readonly Job[]) => void }>();
  let news = new Map<string, Job>();
  let telling: ReturnType<typeof setTimeout> | undefined;
  let rank = 0;
  let guards = 0;
  let isHolding = false;
  let hasFollowed = false;
  let jobs: readonly Job[] = [];
  let summary: JobSummary = { running: 0, failed: 0, unseen: 0 };

  const nextRank = () => {
    rank += 1;
    return rank;
  };

  const hold = () => {
    const mustHold =
      guards > 0 &&
      [...entries.values()].some(({ job }) => isActiveJob(job) && job.leaves === "lost");
    if (mustHold === isHolding) return;
    isHolding = mustHold;
    if (mustHold) globalThis.addEventListener?.("beforeunload", holdPage);
    else globalThis.removeEventListener?.("beforeunload", holdPage);
  };

  const arrange = () => {
    const all = [...entries.values()].toSorted(inOrder);
    const next = all.map(({ job }) => job);
    const isSame = next.length === jobs.length && next.every((job, index) => job === jobs[index]);
    const count = (test: (entry: Entry) => boolean) => all.filter(test).length;
    const nextSummary = keepEqual(summary, {
      running: count(({ job }) => isActiveJob(job)),
      failed: count(({ job }) => job.status === "failed"),
      unseen: count(({ job, isSeen }) => !isActiveJob(job) && !isSeen),
    });
    if (isSame && nextSummary === summary) return false;
    if (!isSame) jobs = next;
    summary = nextSummary;
    return true;
  };

  const publish = () => {
    if (!arrange()) return;
    hold();
    for (const listener of listeners) listener();
  };

  const addNews = (job: Job) => {
    if (tellers.size === 0 || (job.status !== "done" && job.status !== "failed")) return;
    news.set(job.id, job);
    telling ??= setTimeout(() => {
      const ended = [...news.values()];
      news = new Map();
      telling = undefined;
      const [teller] = tellers;
      teller?.tell(ended);
    }, gathering);
  };

  const save = (gone: ReadonlySet<string> = new Set()) => {
    if (!keep) return;
    const mine = [...entries.values()]
      .filter(({ job, from }) => from !== "followed" && !isActiveJob(job))
      .map(({ job }) => jobToSave(job));
    const others = savedJobs(keep.read()).filter(({ id }) => !entries.has(id) && !gone.has(id));
    keep.write(
      [...mine, ...others].toSorted((a, b) => b.endedAt! - a.endedAt!).slice(0, Math.max(most, 0)),
    );
  };

  const dropOldest = () => {
    const finished = [...entries.values()]
      .filter(({ job, from }) => from !== "followed" && !isActiveJob(job))
      .toSorted(inOrder);
    for (const { job } of finished.slice(Math.max(most, 0))) entries.delete(job.id);
  };

  const insert = ({ id = newId(), status = "running", ...rest }: NewJob): Entry => {
    const known = entries.get(id);
    if (known && isActiveJob(known.job)) throw new Error(`A job with the id "${id}" already runs.`);
    const entry: Entry = {
      job: tidyJob({ ...rest, id, status, startedAt: Date.now() }),
      from: "own",
      rank: nextRank(),
      isSeen: false,
      stop: new AbortController(),
    };
    entries.set(id, entry);
    hidden.delete(id);
    return entry;
  };

  const isOpen = (entry: Entry, stop: AbortController) =>
    entry.stop === stop && isActiveJob(entry.job) && entries.get(entry.job.id) === entry;

  const update = (entry: Entry, stop: AbortController, change: JobChange) => {
    if (!isOpen(entry, stop)) return;
    entry.job = changed(entry.job, change);
    publish();
  };

  const end = (
    entry: Entry,
    stop: AbortController,
    status: Extract<JobStatus, "done" | "failed" | "canceled">,
    { result, error }: { result?: JobResult | undefined; error?: string | undefined } = {},
  ) => {
    if (!isOpen(entry, stop)) return;
    entry.job = changed(entry.job, {
      status,
      endedAt: Date.now(),
      canCancel: undefined,
      isCanceling: undefined,
      canRetry: status === "failed" && entry.again ? true : undefined,
      result,
      error,
    });
    entry.rank = nextRank();
    entry.isSeen = false;
    if (!entry.job.canRetry) delete entry.again;
    addNews(entry.job);
    dropOldest();
    save();
    publish();
  };

  const attempt = async <T>(
    entry: Entry,
    work: (context: JobContext) => Promise<T> | T,
    { result, error }: JobRunOptions<T>,
    onCanceled: () => void = () => undefined,
  ): Promise<T> => {
    const stop = entry.stop!;
    let value: T;
    try {
      value = await work({
        signal: stop.signal,
        report: (change) => update(entry, stop, change),
      });
    } catch (cause) {
      if (stop.signal.aborted || isAbort(cause)) {
        end(entry, stop, "canceled");
        onCanceled();
      } else {
        let text: string | undefined;
        try {
          text = error?.(cause);
        } finally {
          end(entry, stop, "failed", { error: text });
        }
      }
      throw cause;
    }
    let shown: JobResult | undefined;
    try {
      shown = result?.(value);
    } finally {
      end(entry, stop, "done", { result: shown });
    }
    return value;
  };

  const remove = (ids: readonly string[]) => {
    const gone = new Set<string>();
    for (const id of ids) {
      const entry = entries.get(id);
      if (!entry || isActiveJob(entry.job)) continue;
      if (entry.from === "followed") hidden.add(id);
      entries.delete(id);
      gone.add(id);
    }
    if (gone.size === 0) return;
    save(gone);
    publish();
  };

  const kept = savedJobs(keep?.read()).slice(0, Math.max(most, 0));
  for (const job of kept.toReversed())
    entries.set(job.id, { job: jobToSave(job), from: "kept", rank: nextRank(), isSeen: true });
  arrange();

  const offered = new Map<object, { users: number; withdraw: () => void }>();

  return {
    read: () => jobs,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    summary: () => summary,
    tell: (listener) => {
      const teller = { tell: listener };
      tellers.add(teller);
      return () => void tellers.delete(teller);
    },
    add: (job) => {
      const entry = insert(job);
      const stop = entry.stop!;
      publish();
      return {
        id: entry.job.id,
        signal: stop.signal,
        update: (change) => update(entry, stop, change),
        finish: (result) => end(entry, stop, "done", { result }),
        fail: (error) =>
          end(entry, stop, stop.signal.aborted ? "canceled" : "failed", {
            error: stop.signal.aborted ? undefined : error,
          }),
      };
    },
    run: <T>(
      job: NewJob,
      work: (context: JobContext) => Promise<T> | T,
      options: JobRunOptions<T> = {},
    ): Promise<T> => {
      const entry = insert({ canCancel: true, ...job });
      if (options.retry) entry.again = () => attempt(entry, work, options);
      publish();
      const started: { promise?: Promise<T> } = {};
      const quiet = () => void started.promise?.catch(() => undefined);
      const promise = attempt(entry, work, options, quiet);
      started.promise = promise;
      if (entry.job.status === "canceled") quiet();
      return promise;
    },
    follow: (given) => {
      const next = new Map(given.map((job) => [job.id, job]));
      for (const [id, { from }] of entries)
        if (from === "followed" && !next.has(id)) entries.delete(id);
      for (const id of hidden) if (!next.has(id)) hidden.delete(id);
      for (const [id, job] of next) {
        const known = entries.get(id);
        if (known?.from === "own") continue;
        if (hidden.has(id) && !isActiveJob(job)) continue;
        hidden.delete(id);
        const last = known?.from === "followed" ? known : undefined;
        const isStopping = last?.job.isCanceling && isActiveJob(job) && isActiveJob(last.job);
        const entry: Entry = {
          job: keepEqual(
            last?.job,
            tidyJob({ ...job, ...(isStopping && { canCancel: false, isCanceling: true }) }),
          ),
          from: "followed",
          rank: last?.rank ?? nextRank(),
          isSeen: known ? known.isSeen && !isActiveJob(known.job) : !hasFollowed,
        };
        entries.set(id, entry);
        if (!entry.isSeen && (!known || isActiveJob(known.job))) addNews(entry.job);
      }
      hasFollowed = true;
      publish();
    },
    cancel: (id) => {
      const entry = entries.get(id);
      if (!entry || !isActiveJob(entry.job) || !entry.job.canCancel) return;
      entry.job = changed(entry.job, { canCancel: false, isCanceling: true });
      publish();
      if (entry.stop) entry.stop.abort();
      else onCancel?.(id);
    },
    retry: (id) => {
      const entry = entries.get(id);
      if (!entry || isActiveJob(entry.job) || !entry.job.canRetry) return;
      if (!entry.again) {
        entry.job = changed(entry.job, { canRetry: false });
        publish();
        onRetry?.(id);
        return;
      }
      entry.stop = new AbortController();
      entry.job = changed(entry.job, {
        status: "running",
        startedAt: Date.now(),
        endedAt: undefined,
        error: undefined,
        canRetry: undefined,
        canCancel: true,
      });
      entry.rank = nextRank();
      save(new Set([id]));
      publish();
      entry.again().catch((cause: unknown) => {
        if (entry.job.status !== "canceled") globalThis.reportError?.(cause);
      });
    },
    dismiss: (id) => remove([id]),
    clearFinished: () => remove([...entries.keys()]),
    markSeen: () => {
      for (const entry of entries.values()) if (!isActiveJob(entry.job)) entry.isSeen = true;
      publish();
    },
    guard: () => {
      let isOver = false;
      guards += 1;
      hold();
      return () => {
        if (isOver) return;
        isOver = true;
        guards -= 1;
        hold();
      };
    },
    offer: (operator, { noun = "Jobs" } = {}) => {
      let isOver = false;
      const known = offered.get(operator) ?? {
        users: 0,
        withdraw: operator.offer(jobActions(() => jobs, noun)),
      };
      offered.set(operator, known);
      known.users += 1;
      return () => {
        if (isOver) return;
        isOver = true;
        known.users -= 1;
        if (known.users > 0) return;
        offered.delete(operator);
        known.withdraw();
      };
    },
  };
}
