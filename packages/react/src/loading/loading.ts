"use client";

import { loaderDelay, loaderMinimum } from "@culmen/core";
import { useEffect, useState } from "react";

function createHold(setHeld: (held: boolean) => void) {
  let timers: ReturnType<typeof setTimeout>[] = [];
  let isHeld = false;
  const stop = () => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
  };
  const hold = (next: boolean) => {
    isHeld = next;
    setHeld(next);
  };
  const start = () => {
    if (isHeld) return;
    stop();
    timers = [
      setTimeout(hold, loaderDelay, true),
      setTimeout(hold, loaderDelay + loaderMinimum, false),
    ];
  };
  const finish = () => {
    if (!isHeld) stop();
  };
  return { start, finish };
}

export function useLoading(pending: boolean): boolean {
  const [isHeld, setHeld] = useState(false);
  const [{ start, finish }] = useState(() => createHold(setHeld));
  useEffect(() => {
    if (!pending) return;
    start();
    return finish;
  }, [pending, start, finish]);
  return pending || isHeld;
}
