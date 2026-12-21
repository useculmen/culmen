import { createEffect, createSignal, type Accessor } from "solid-js";
import { loaderRemaining } from "@culmen/core";

export function createLoading(pending: Accessor<boolean>): Accessor<boolean> {
  const [held, setHeld] = createSignal(false);
  let started: number | undefined;
  createEffect(pending, (active) => {
    if (active) {
      started ??= performance.now();
      setHeld(true);
      return;
    }
    if (started === undefined) return;
    const release = () => {
      started = undefined;
      setHeld(false);
    };
    const remaining = loaderRemaining(performance.now() - started);
    if (remaining === 0) {
      release();
      return;
    }
    const timer = setTimeout(release, remaining);
    return () => clearTimeout(timer);
  });
  return () => pending() || held();
}
