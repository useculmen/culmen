"use client";

import { a2uiSurfaceMessages } from "@culmen/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useMessages } from "../locale/locale.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import type { A2uiRenderer, A2uiRendererProps } from "./types.ts";

export const loadA2uiRenderer = (load: () => Promise<A2uiRenderer>): A2uiRenderer => {
  let loading: Promise<void> | undefined;
  let loaded: A2uiRenderer | undefined;
  const redraws = new Set<() => void>();
  const subscribe = (redraw: () => void) => {
    redraws.add(redraw);
    return () => {
      redraws.delete(redraw);
    };
  };
  const start = () =>
    (loading ??= load().then(
      (renderer) => {
        loaded = renderer;
        for (const redraw of redraws) redraw();
      },
      (error: unknown) => {
        loading = undefined;
        reportError(error);
        throw error;
      },
    ));

  function Loading(props: A2uiRendererProps) {
    const { t } = useMessages(a2uiSurfaceMessages);
    const [hasFailed, setFailed] = useState(false);
    const Loaded = useSyncExternalStore(
      subscribe,
      () => loaded,
      () => undefined,
    );
    useEffect(() => {
      let isShown = true;
      start().catch(() => {
        if (isShown) setFailed(true);
      });
      return () => {
        isShown = false;
      };
    }, []);
    if (Loaded) return <Loaded {...props} />;
    if (hasFailed)
      return <p className="culmen-a2ui-surface__error">{t("a2uiSurface.partFailed")}</p>;
    return <Skeleton className="culmen-a2ui-surface__pending" shape="text" />;
  }
  return Loading;
};
