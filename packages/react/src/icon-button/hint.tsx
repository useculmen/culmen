"use client";

import { watchHint } from "@culmen/core/controls";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import type { IconTooltipProps } from "./types.ts";

interface Hint {
  Tip: ComponentType<IconTooltipProps>;
  anchor: HTMLElement;
}

const loadTooltip = () => import("./icon-tooltip.tsx");

export function useHint<E extends HTMLElement>(text: string) {
  const anchor = useRef<E>(null);
  const [hint, setHint] = useState<Hint>();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const element = anchor.current!;
    let loaded = false;
    let wanted = false;
    const unwatch = watchHint(element, (shown) => {
      wanted = shown;
      if (!shown || loaded) {
        setOpen(shown);
        return;
      }
      void loadTooltip().then(({ IconTooltip }) => {
        if (!wanted) return;
        loaded = true;
        flushSync(() => setHint({ Tip: IconTooltip, anchor: element }));
        setOpen(true);
      });
    });
    return () => {
      wanted = false;
      unwatch();
      setOpen(false);
    };
  }, []);
  const tip = hint && (
    <hint.Tip anchor={hint.anchor} open={open} onClose={() => setOpen(false)} text={text} />
  );
  return { anchor, tip };
}
