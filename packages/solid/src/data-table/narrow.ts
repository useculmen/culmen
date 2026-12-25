import { watchNarrow } from "@culmen/core/controls";
import { keepColumnFocus } from "@culmen/core/engines/columns";
import { createEffect, createMemo, createSignal, type Accessor } from "solid-js";

export function createNarrow(root: () => HTMLElement, folds: Accessor<boolean>) {
  const [isNarrow, setNarrow] = createSignal(false);
  const isWatched = createMemo(folds);
  const narrow = createMemo(() => isWatched() && isNarrow());
  let refocus: (() => void) | undefined;
  createEffect(isWatched, (watched) => {
    if (!watched) return undefined;
    return watchNarrow(root(), "--culmen-data-table-breakpoint", (next) => {
      refocus = keepColumnFocus(root());
      setNarrow(next);
    });
  });
  createEffect(narrow, () => {
    refocus?.();
    refocus = undefined;
  });
  return narrow;
}
