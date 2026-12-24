import type { DrawnSpan, MovingSpan, TimeState } from "@culmen/core/engines/time-primitive";
import { useLayoutEffect, useMemo, useSyncExternalStore, type KeyboardEvent } from "react";

export const ignoreHeldPress = ({ nativeEvent: event }: KeyboardEvent) => {
  if (!event.repeat) return;
  const onButton = event.target instanceof HTMLButtonElement;
  if (event.key === "Enter" || (event.key === " " && onButton)) event.preventDefault();
};

interface TimeStore {
  get: () => TimeState;
  subscribe: (listener: () => void) => () => void;
}

interface TimeSource extends TimeStore {
  api: { release: () => void };
}

interface MovingView {
  moving: MovingSpan | null;
  drawn: DrawnSpan | null;
  from: unknown;
}

const still: MovingView = { moving: null, drawn: null, from: undefined };

const createMovingStore = (source: TimeStore) => {
  const listeners = new Set<() => void>();
  let view = still;
  let data: unknown;
  const show = (next: MovingView) => {
    if (next.moving === view.moving && next.drawn === view.drawn) return;
    view = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => view,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    connect: () => {
      const read = () => {
        const { moving, drawn } = source.get();
        const last = view.moving;
        if (moving) {
          const isSame = last?.shift === moving.shift && last.dropped === moving.dropped;
          show({ moving: isSame ? last : moving, drawn, from: isSame ? view.from : data });
        } else show({ moving: null, drawn, from: view.from });
      };
      read();
      return source.subscribe(read);
    },
    follow: (next: unknown) => {
      data = next;
      if (view.moving?.dropped && view.from !== data) show({ ...view, moving: null });
    },
  };
};

export type MovingStore = Pick<ReturnType<typeof createMovingStore>, "get" | "subscribe">;

export const useMovingStore = (source: TimeSource, data: unknown): MovingStore => {
  const store = useMemo(() => createMovingStore(source), [source]);
  useLayoutEffect(() => {
    const disconnect = store.connect();
    return () => {
      source.api.release();
      disconnect();
    };
  }, [source, store]);
  useLayoutEffect(() => store.follow(data), [store, data]);
  return store;
};

export const useMoving = <T extends string | number | boolean | object | null>(
  store: MovingStore,
  read: (view: MovingView) => T,
): T =>
  useSyncExternalStore(
    store.subscribe,
    () => read(store.get()),
    () => read(still),
  );
