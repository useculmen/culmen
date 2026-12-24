import { useInsertionEffect, useRef, useState } from "react";

type Actions = Record<string, (...args: never[]) => unknown>;

export function useStableActions<A extends Actions>(actions: A): A {
  const latest = useRef(actions);
  useInsertionEffect(() => {
    latest.current = actions;
  });
  const [stable] = useState(() =>
    Object.fromEntries(
      Object.keys(actions).map((name) => [
        name,
        (...args: never[]) => latest.current[name]!(...args),
      ]),
    ),
  );
  return stable as A;
}
