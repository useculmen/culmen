import { keepEqual, keepEqualItems } from "@culmen/core";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

const createKept = <T>(keep: (last: T | undefined, next: T) => T) => {
  let given: T | undefined;
  let kept: T | undefined;
  return (next: T) => {
    if (kept !== undefined && Object.is(given, next)) return kept;
    given = next;
    kept = keep(kept, next);
    return kept;
  };
};

export function useKept<T>(next: T) {
  const [keep] = useState(() => createKept<T>(keepEqual));
  return keep(next);
}

export function useKeptList<T>(next: readonly T[]) {
  const [keep] = useState(() => createKept<readonly T[]>(keepEqualItems));
  return keep(next);
}

export const sameProps = <Props extends object>(before: Props, after: Props): boolean => {
  const names = Object.keys(after) as (keyof Props)[];
  return (
    names.length === Object.keys(before).length &&
    names.every((name) =>
      Object.is(
        name === "children" ? after[name] : keepEqual(before[name], after[name]),
        before[name],
      ),
    )
  );
};

export function useKeptCallback<Callback extends (...given: never[]) => void>(
  callback: Callback,
): Callback {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  return useCallback((...given: Parameters<Callback>) => latest.current(...given), []) as Callback;
}
