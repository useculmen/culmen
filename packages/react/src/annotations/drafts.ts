import { createAnnotationDrafts, type Annotation, type AnnotationDrafts } from "@culmen/core";
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { AddHandler, SettleHandler } from "./types.ts";

export function useDrafts<About extends object>(
  items: readonly Annotation[],
  isSameTarget: (target: Annotation | About, about: About) => boolean,
) {
  const [drafts] = useState(() =>
    createAnnotationDrafts<About>({
      items,
      isSameTarget,
      draw: (change) => flushSync(change),
    }),
  );
  useLayoutEffect(() => drafts.settle(items), [drafts, items]);
  return drafts;
}

export function useOpenDrafts<About extends object>(
  drafts: AnnotationDrafts<About>,
  isHere: ((about: About) => boolean) | undefined,
): number[] {
  const read = () =>
    drafts
      .places()
      .filter(({ about, isOpen }) => isOpen && (isHere?.(about) ?? true))
      .map(({ key }) => key)
      .join(" ");
  const keys = useSyncExternalStore(drafts.subscribe, read, read);
  return keys === "" ? [] : keys.split(" ").map(Number);
}

export interface ThreadHandlers<New> {
  onAdd: AddHandler<New> | undefined;
  onResolve: SettleHandler | undefined;
  onReopen: SettleHandler | undefined;
}

export function useThreadHandlers<New>({
  onAdd,
  onResolve,
  onReopen,
}: ThreadHandlers<New>): ThreadHandlers<New> {
  const latest = useRef({ onAdd, onResolve, onReopen });
  useLayoutEffect(() => {
    latest.current = { onAdd, onResolve, onReopen };
  });
  const canAdd = onAdd !== undefined;
  const canResolve = onResolve !== undefined;
  const canReopen = onReopen !== undefined;
  return useMemo(
    () => ({
      onAdd: canAdd ? (...given) => latest.current.onAdd?.(...given) : undefined,
      onResolve: canResolve ? (...given) => latest.current.onResolve?.(...given) : undefined,
      onReopen: canReopen ? (...given) => latest.current.onReopen?.(...given) : undefined,
    }),
    [canAdd, canResolve, canReopen],
  );
}
