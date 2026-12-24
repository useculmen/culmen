export function createClock() {
  const listeners = new Set<() => void>();
  let at = 0;
  let measured: number | undefined;
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    at: () => at,
    measured: () => measured,
    set: (next: { at?: number; measured?: number | undefined }) => {
      if (next.at !== undefined) at = next.at;
      if ("measured" in next) measured = next.measured;
      for (const listener of listeners) listener();
    },
  };
}

export type Clock = ReturnType<typeof createClock>;
