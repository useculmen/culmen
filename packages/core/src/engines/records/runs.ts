import type { RecordView } from "./view.ts";

export interface RecordFailure {
  id: string;
  message: string;
}

export interface RecordActionContext {
  signal: AbortSignal;
  allRows: boolean;
  view: RecordView;
}

export interface RecordAction {
  id: string;
  label: string;
  danger?: boolean;
  batch?: number;
  run: (
    ids: readonly string[],
    context: RecordActionContext,
  ) => Promise<readonly RecordFailure[] | void>;
}

export interface RecordRun {
  action: string;
  status: "running" | "done" | "failed" | "canceled";
  total: number;
  done: number;
  failures: readonly RecordFailure[];
  notChanged: number;
}

export interface RecordRunRequest extends Omit<RecordActionContext, "signal"> {
  total?: number;
}

export interface RecordRuns {
  state: () => RecordRun | null;
  start: (
    action: Pick<RecordAction, "id" | "batch" | "run">,
    ids: readonly string[],
    request: RecordRunRequest,
  ) => boolean;
  cancel: () => void;
  dismiss: () => void;
}

const partsOf = (ids: readonly string[], size: number) =>
  Array.from({ length: Math.ceil(ids.length / size) }, (_, at) =>
    ids.slice(at * size, (at + 1) * size),
  );

export const createRecordRuns = (onChange: (run: RecordRun | null) => void): RecordRuns => {
  let run: RecordRun | null = null;
  let running: AbortController | undefined;

  const change = (next: RecordRun | null) => {
    run = next;
    onChange(run);
  };

  const start: RecordRuns["start"] = (action, given, { allRows, view, total }) => {
    const ids = [...new Set(given)];
    if (running || (ids.length === 0 && !allRows)) return false;
    const mine = new AbortController();
    running = mine;
    const { signal } = mine;
    const isWhole = allRows || action.batch === undefined;
    const parts = isWhole ? [ids] : partsOf(ids, Math.max(1, Math.floor(action.batch!)));
    let now: RecordRun = {
      action: action.id,
      status: "running",
      total: (allRows ? total : undefined) ?? ids.length,
      done: 0,
      failures: [],
      notChanged: 0,
    };

    const runPart = async (part: readonly string[]) => {
      try {
        const failures = (await action.run(part, { signal, allRows, view })) ?? [];
        return { failures, hasFailed: failures.length > 0, hasThrown: false };
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        return { failures: part.map((id) => ({ id, message })), hasFailed: true, hasThrown: true };
      }
    };

    const runParts = async () => {
      let hasFailed = false;
      for (const [at, part] of parts.entries()) {
        if (signal.aborted) return;
        const result = await runPart(part);
        if (running !== mine) return;
        hasFailed ||= result.hasFailed;
        const isLast = at === parts.length - 1;
        if (isLast) running = undefined;
        const failures = [...now.failures, ...result.failures];
        const isEvery = allRows && result.hasThrown;
        now = {
          ...now,
          status: isLast ? (hasFailed ? "failed" : "done") : "running",
          done: isLast ? now.total : now.done + part.length,
          failures,
          notChanged: isEvery ? now.total : new Set(failures.map(({ id }) => id)).size,
        };
        change(now);
      }
    };

    change(now);
    void runParts();
    return true;
  };

  return {
    state: () => run,
    start,
    cancel: () => {
      if (!running || !run) return;
      running.abort();
      running = undefined;
      change({ ...run, status: "canceled" });
    },
    dismiss: () => {
      if (!running && run) change(null);
    },
  };
};
