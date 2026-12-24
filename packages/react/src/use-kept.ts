import { keepEqual } from "@culmen/core";
import { useState } from "react";

const createKept = <T>() => {
  let given: T | undefined;
  let kept: T | undefined;
  return (next: T) => {
    if (kept !== undefined && Object.is(given, next)) return kept;
    given = next;
    kept = keepEqual(kept, next);
    return kept;
  };
};

export function useKept<T>(next: T) {
  const [keep] = useState(createKept<T>);
  return keep(next);
}
