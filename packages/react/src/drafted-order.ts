import type { ReorderPrimitiveState } from "@culmen/core/engines/reorder-primitive";
import { useSyncExternalStore } from "react";

interface ReorderStore {
  get: () => ReorderPrimitiveState;
  subscribe: (listener: () => void) => () => void;
}

export const useDraftedOrder = (store: ReorderStore, order: readonly string[]) =>
  useSyncExternalStore(
    store.subscribe,
    () => store.get().moving?.order,
    () => undefined,
  ) ?? order;
