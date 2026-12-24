"use client";

import { watchHint } from "@culmen/core/controls";
import { useEffect, useEffectEvent, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import type { HintPlacement, IconTooltipProps } from "./types.ts";

interface Hint {
  Tip: ComponentType<IconTooltipProps>;
  anchor: HTMLElement;
}

const loadTooltip = () => import("./icon-tooltip.tsx");

export function useHint<E extends HTMLElement>(
  text: string | undefined,
  placement: HintPlacement = {},
) {
  const anchor = useRef<E>(null);
  const [hint, setHint] = useState<Hint>();
  const [open, setOpen] = useState(false);
  const isOff = text === undefined;
  if (isOff && open) setOpen(false);
  const isWanted = useEffectEvent((shown: boolean) => shown && !isOff);
  useEffect(() => {
    const element = anchor.current!;
    let loaded = false;
    let wanted = false;
    const unwatch = watchHint(element, (shown) => {
      wanted = isWanted(shown);
      if (!wanted || loaded) {
        setOpen(wanted);
        return wanted;
      }
      void loadTooltip().then(({ IconTooltip }) => {
        if (!wanted) return;
        loaded = true;
        flushSync(() => setHint({ Tip: IconTooltip, anchor: element }));
        setOpen(true);
      });
      return true;
    });
    return () => {
      wanted = false;
      unwatch();
      setOpen(false);
    };
  }, []);
  const tip = hint && !isOff && (
    <hint.Tip
      {...placement}
      anchor={hint.anchor}
      open={open}
      onClose={() => setOpen(false)}
      text={text}
    />
  );
  return { anchor, tip };
}
