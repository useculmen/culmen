import type { ChangeDetails } from "@culmen/core";
import { useLayoutEffect, useState, type RefObject } from "react";

type Removal = Pick<ChangeDetails, "canceled">;

interface FocusPlaces {
  list: RefObject<HTMLElement | null>;
  control: string;
  fallback: RefObject<HTMLElement | null>;
}

function createListFocus({ list, control, fallback }: FocusPlaces) {
  const removals = new Map<string, Removal>();
  let before: readonly string[] = [];

  const focusNear = (index: number) => {
    const rows = [...(list.current?.children ?? [])];
    const near = [...rows.slice(index), ...rows.slice(0, index).toReversed()];
    const next = near.flatMap((row) => row.querySelector<HTMLElement>(control) ?? []).at(0);
    (next ?? fallback.current)?.focus();
  };

  return {
    keepAfter: (id: string, removal: Removal) => {
      removals.set(id, removal);
    },
    follow: (now: readonly string[]) => {
      const gone = [...removals].filter(([id]) => !now.includes(id));
      for (const [id] of gone) removals.delete(id);
      const last = gone.findLast(([, removal]) => !removal.canceled);
      const index = last ? before.indexOf(last[0]) : -1;
      before = now;
      if (!last) return;
      queueMicrotask(() => {
        if (document.activeElement === document.body) focusNear(Math.max(0, index));
      });
    },
  };
}

export function useListFocus(items: readonly { id: string }[], places: FocusPlaces) {
  const [focus] = useState(() => createListFocus(places));
  useLayoutEffect(() => focus.follow(items.map(({ id }) => id)), [focus, items]);
  return focus.keepAfter;
}
