import { useSyncExternalStore } from "react";

export const createScreenStore = <State extends object>(first: State) => {
  const listeners = new Set<() => void>();
  let state = first;
  return {
    get: () => state,
    set: (next: Partial<State>) => {
      state = { ...state, ...next };
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
};

export function useScreen<T>(
  { subscribe }: { subscribe: (listener: () => void) => () => void },
  read: () => T,
): T {
  return useSyncExternalStore(subscribe, read, read);
}

export const cached = <Given extends readonly unknown[], Result>(
  work: (...given: Given) => Result,
) => {
  let last: { given: Given; result: Result } | undefined;
  return (...given: Given) => {
    if (!last?.given.every((value, index) => Object.is(value, given[index])))
      last = { given, result: work(...given) };
    return last!.result;
  };
};

export const keepingItems = <T>() => {
  let last: readonly T[] = [];
  return (next: readonly T[]) => {
    const isSame = last.length === next.length && next.every((item, index) => item === last[index]);
    if (!isSame) last = next;
    return last;
  };
};
