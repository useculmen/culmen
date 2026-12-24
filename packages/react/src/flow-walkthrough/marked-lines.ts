import type { LinkPlace } from "@culmen/core/engines/walkthrough";
import { useSyncExternalStore } from "react";

interface Marks {
  pointed: string | null;
  lit: string | null;
}

const none: Marks = { pointed: null, lit: null };

export const createMarks = () => {
  const listeners = new Set<() => void>();
  let marks = none;
  return {
    get: () => marks,
    set: (next: Partial<Marks>) => {
      marks = { ...marks, ...next };
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
};

export type MarkStore = ReturnType<typeof createMarks>;

export const useMark = (
  store: MarkStore,
  { id, from, to }: Pick<LinkPlace, "id" | "from" | "to">,
  isOverview: boolean,
) => {
  const mark = useSyncExternalStore(
    store.subscribe,
    () => {
      const { pointed, lit } = store.get();
      const isNear = pointed === from || pointed === to;
      if (lit === id || (isOverview && isNear)) return "lit";
      return isOverview && pointed !== null ? "quiet" : undefined;
    },
    () => undefined,
  );
  return {
    "data-lit": mark === "lit" ? "" : undefined,
    "data-quiet": mark === "quiet" ? "" : undefined,
  };
};
