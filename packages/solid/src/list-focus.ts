import { createEffect } from "solid-js";

interface Removal {
  readonly canceled: boolean;
}

interface FocusPlaces {
  list: () => Element | undefined;
  control: string;
  fallback: () => HTMLElement;
}

export function createListFocus(
  ids: () => readonly string[],
  { list, control, fallback }: FocusPlaces,
) {
  const removals = new Map<string, Removal>();
  let before: readonly string[] = [];

  const focusNear = (index: number) => {
    const rows = [...(list()?.children ?? [])];
    const near = [...rows.slice(index), ...rows.slice(0, index).toReversed()];
    const next = near.flatMap((row) => row.querySelector<HTMLElement>(control) ?? []).at(0);
    (next ?? fallback()).focus();
  };

  createEffect(
    () => [...ids()],
    (now) => {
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
  );

  return (id: string, removal: Removal) => {
    removals.set(id, removal);
  };
}
