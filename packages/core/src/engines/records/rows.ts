import { keepEqual } from "../../keep-equal.ts";
import type { GridOrder, GridPage, RowSource } from "../grid/source.ts";

export interface RecordRowsState<T> {
  rows: readonly T[];
  total: number | null;
  page: number;
  loading: boolean;
  failed: boolean;
  outdated: boolean;
}

export interface RecordRows<T> {
  state: () => RecordRowsState<T>;
  ask: (order: GridOrder, page: number, pageSize: number) => void;
  retry: () => void;
  refresh: () => void;
  destroy: () => void;
}

interface Wanted {
  order: GridOrder;
  page: number;
  pageSize: number;
}

export const createRecordRows = <T>(
  source: RowSource<T>,
  onChange: (state: RecordRowsState<T>) => void,
  held?: RecordRowsState<T>,
): RecordRows<T> => {
  let state: RecordRowsState<T> = held ?? {
    rows: [],
    total: null,
    page: 1,
    loading: true,
    failed: false,
    outdated: false,
  };
  let wanted: Wanted | undefined;
  let running: AbortController | undefined;
  let changedWhileRunning = false;
  let isDestroyed = false;
  let unsubscribe: (() => void) | undefined;

  const change = (patch: Partial<RecordRowsState<T>>) => {
    state = { ...state, ...patch };
    onChange(state);
  };

  const load = () => {
    if (!wanted || isDestroyed) return;
    running?.abort();
    const mine = new AbortController();
    running = mine;
    changedWhileRunning = false;
    const { order, page, pageSize } = wanted;

    const fail = () => {
      if (running !== mine) return;
      running = undefined;
      change({ loading: false, failed: true, outdated: state.total !== null });
    };

    const take = (answer: GridPage<T>) => {
      if (running !== mine) return;
      let rows: T[];
      let total: number;
      try {
        rows = answer.rows.map(({ data }) => data);
        total = answer.total;
      } catch {
        fail();
        return;
      }
      running = undefined;
      const last = Math.max(1, Math.ceil(total / pageSize));
      if (rows.length === 0 && page > last) {
        wanted = { order, page: last, pageSize };
        load();
        return;
      }
      const isOld = changedWhileRunning;
      change({ rows, total, page, loading: isOld, failed: false, outdated: isOld });
      if (changedWhileRunning) load();
    };

    let answer: ReturnType<typeof source.query>;
    try {
      answer = source.query(
        { ...order, offset: (page - 1) * pageSize, limit: pageSize },
        mine.signal,
      );
    } catch {
      fail();
      return;
    }
    if (!(answer instanceof Promise)) {
      take(answer);
      return;
    }
    void answer.then(take, fail);
    change({ loading: true, failed: false });
  };

  const refresh = () => {
    if (!wanted) return;
    const outdated = state.total !== null;
    if (running) {
      changedWhileRunning = true;
      change({ outdated });
      return;
    }
    state = { ...state, outdated };
    load();
  };

  return {
    state: () => state,
    ask: (order, page, pageSize) => {
      if (isDestroyed) return;
      unsubscribe ??= source.subscribe?.(refresh);
      const next = keepEqual(wanted, { order, page, pageSize });
      if (next === wanted) return;
      wanted = next;
      load();
    },
    retry: () => {
      if (!running) load();
    },
    refresh,
    destroy: () => {
      isDestroyed = true;
      wanted = undefined;
      running?.abort();
      running = undefined;
      unsubscribe?.();
    },
  };
};
