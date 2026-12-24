import { keepEqualItems } from "@culmen/core";
import { useState } from "react";

export interface KeptItem<T> {
  key: number;
  item: T;
}

const createKeptItems = <T>() => {
  let given: readonly T[] | undefined;
  let kept: readonly KeptItem<T>[] = [];
  let made = 0;
  return (next: readonly T[]) => {
    if (next === given) return kept;
    given = next;
    const items = keepEqualItems(
      kept.map(({ item }) => item),
      next,
    );
    const unused = new Set(kept);
    kept = items.map((item) => {
      for (const last of unused) {
        if (!Object.is(last.item, item)) continue;
        unused.delete(last);
        return last;
      }
      made += 1;
      return { key: made, item };
    });
    return kept;
  };
};

export function useKeptItems<T>(next: readonly T[]) {
  const [keep] = useState(createKeptItems<T>);
  return keep(next);
}
