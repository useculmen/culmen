import { createEffect, createSignal, flush, onCleanup } from "solid-js";
import { onLeaveOrEscape } from "@culmen/core/controls";
import type { NarrowDrawer } from "./narrow-drawer.tsx";

export function createNarrowDrawer(
  isDrawn: () => boolean,
  isOpen: () => boolean,
  close: () => void,
) {
  const [Loaded, setLoaded] = createSignal<typeof NarrowDrawer>();
  const [ready, setReady] = createSignal(false);
  let loading = false;
  let isGone = false;
  onCleanup(() => {
    isGone = true;
  });
  const load = () => {
    if (loading) return;
    loading = true;
    import("./narrow-drawer.tsx").then(
      ({ NarrowDrawer }) => {
        if (isGone) return;
        setLoaded(() => NarrowDrawer);
        flush();
        setReady(true);
      },
      (error: unknown) => {
        loading = false;
        if (!isGone) close();
        reportError(error);
      },
    );
  };
  createEffect(isDrawn, (drawn) => {
    if (drawn) load();
  });
  createEffect(
    () => isDrawn() && isOpen() && !ready(),
    (waiting) => {
      if (!waiting) return;
      load();
      return onLeaveOrEscape(close);
    },
  );
  return { Loaded, open: () => ready() && isOpen() };
}
