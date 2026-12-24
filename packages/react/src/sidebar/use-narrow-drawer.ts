"use client";

import { onLeaveOrEscape } from "@culmen/core/controls";
import { useEffect, useEffectEvent, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import type { NarrowDrawerProps } from "./narrow-drawer.tsx";

const loadDrawer = () => import("./narrow-drawer.tsx");

export function useNarrowDrawer(isDrawn: boolean, isOpen: boolean, close: () => void) {
  const [Loaded, setLoaded] = useState<ComponentType<NarrowDrawerProps>>();
  const [isReady, setReady] = useState(false);
  const loading = useRef(false);
  const isWaiting = isDrawn && isOpen && !isReady;
  const cancel = useEffectEvent(() => close());
  const load = useEffectEvent(() => {
    if (loading.current) return;
    loading.current = true;
    loadDrawer().then(
      ({ NarrowDrawer }) => {
        flushSync(() => setLoaded(() => NarrowDrawer));
        setReady(true);
      },
      (error: unknown) => {
        loading.current = false;
        close();
        reportError(error);
      },
    );
  });
  useEffect(() => {
    if (isDrawn) load();
  }, [isDrawn]);
  useEffect(() => {
    if (!isWaiting) return;
    load();
    return onLeaveOrEscape(() => cancel());
  }, [isWaiting]);
  return { Loaded, open: isReady && isOpen };
}
