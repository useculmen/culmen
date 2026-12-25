import { watchNarrow } from "@culmen/core/controls";
import { keepColumnFocus } from "@culmen/core/engines/columns";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";

export function useNarrow(root: RefObject<HTMLElement | null>, folds: boolean) {
  const [isNarrow, setNarrow] = useState(false);
  const refocus = useRef<{ isNarrow: boolean; run: () => void } | null>(null);
  useLayoutEffect(() => {
    const table = root.current;
    if (!folds || !table) return undefined;
    return watchNarrow(table, "--culmen-data-table-breakpoint", (next) => {
      refocus.current = { isNarrow: next, run: keepColumnFocus(table) };
      setNarrow(next);
    });
  }, [root, folds]);
  const isFolded = folds && isNarrow;
  useLayoutEffect(() => {
    if (refocus.current?.isNarrow !== isFolded) return;
    refocus.current.run();
    refocus.current = null;
  }, [isFolded]);
  return isFolded;
}
