import { sameValue } from "./same-value.ts";

interface Edit<T> {
  replay: (value: T) => T | undefined;
  part: (value: T) => unknown;
}

interface PendingEdit<T> extends Edit<T> {
  result: T;
  at: number;
}

const waitTime = 10_000;

export const createPendingEdits = <T>(stored: () => T, now: () => number = Date.now) => {
  let base: T;
  let pending: PendingEdit<T>[] = [];

  const settle = (next: T) => {
    const values = [base, ...pending.map(({ result }) => result)];
    const lastStored = pending.findLastIndex(({ result }) => sameValue(result, next));
    const oldest = now() - waitTime;
    const waiting = pending.filter(({ part, at }, index) => {
      if (index <= lastStored || at <= oldest) return false;
      const current = part(next);
      return values.slice(0, index + 1).some((value) => sameValue(part(value), current));
    });
    base = next;
    pending = [];
    let value = next;
    for (const edit of waiting) {
      const result = edit.replay(value);
      if (result === undefined || result === value) continue;
      pending.push({ ...edit, result });
      value = result;
    }
  };

  return {
    value: (): T => {
      const next = stored();
      const first = pending[0];
      if (first && (next !== base || now() - first.at >= waitTime)) settle(next);
      if (pending.length === 0) base = next;
      return pending.at(-1)?.result ?? base;
    },
    add: (result: T, edit: Edit<T>) => {
      pending.push({ ...edit, result, at: now() });
    },
  };
};
