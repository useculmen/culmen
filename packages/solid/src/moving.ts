import { createSignal, onCleanup, untrack } from "solid-js";
import type { DrawnSpan, MovingSpan, TimeState } from "@culmen/core/engines/time-primitive";

export const ignoreHeldPress = (event: KeyboardEvent) => {
  if (!event.repeat) return;
  const onButton = event.target instanceof HTMLButtonElement;
  if (event.key === "Enter" || (event.key === " " && onButton)) event.preventDefault();
};

interface MovingStore {
  get: () => TimeState;
  subscribe: (listener: () => void) => () => void;
}

export const createMoving = (store: MovingStore, data: () => unknown) => {
  const [held, setHeld] = createSignal<(MovingSpan & { from: unknown }) | null>(null);
  const [drawn, setDrawn] = createSignal<DrawnSpan | null>(null);
  onCleanup(
    store.subscribe(() =>
      untrack(() => {
        const state = store.get();
        const { moving } = state;
        const latest = data();
        setHeld((last) => {
          if (moving === null) return last?.dropped && last.from !== latest ? last : null;
          return last?.shift === moving.shift && last.dropped === moving.dropped
            ? last
            : { ...moving, from: latest };
        });
        setDrawn(state.drawn);
      }),
    ),
  );
  const moving = () => {
    const current = held();
    const latest = data();
    return !current || (current.dropped && current.from !== latest) ? undefined : current;
  };
  return { held, moving, drawn };
};
