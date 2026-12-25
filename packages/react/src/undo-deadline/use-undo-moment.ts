import { undoRefresh, undoSum, undoTime, type UndoItem } from "@culmen/core";
import { useCallback, useState, useSyncExternalStore } from "react";
import { useKeptCallback } from "../use-kept.ts";

const second = 1000;
const minute = 60 * second;

const sameLook = 20;

const createLook = () => {
  let last: number | undefined;
  return {
    read: (now: () => number) => {
      const time = now();
      if (last === undefined || Math.abs(time - last) >= sameLook) last = time;
      return last;
    },
    forget: () => {
      last = undefined;
    },
  };
};

const shownClock = (items: readonly UndoItem[], now: number) => {
  const sum = undoSum(items, now);
  const time = undoTime(sum);
  const passed = items.flatMap(({ until }) => (until !== undefined && until <= now ? until : []));
  if (time === undefined) return passed.length > 0 ? Math.max(...passed) : undefined;
  if (time === "closed") return Math.max(...passed, new Date(now).setHours(0, 0, 0, 0));
  const left = sum.until! - now;
  const rounded = time === "soon" ? Math.ceil(left / second) * second : left - (left % minute) + 1;
  return Math.max(...passed, sum.until! - rounded);
};

export function useUndoMoment(items: readonly UndoItem[], now: () => number) {
  const readNow = useKeptCallback(now);
  const [look] = useState(createLook);
  const subscribe = useCallback(
    (listener: () => void) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wait = () => {
        const refresh = undoRefresh(undoSum(items, readNow()));
        if (refresh === undefined) return;
        timer = setTimeout(() => {
          look.forget();
          listener();
          wait();
        }, refresh);
      };
      wait();
      return () => clearTimeout(timer);
    },
    [items, readNow, look],
  );
  const clock = useSyncExternalStore(
    subscribe,
    () => shownClock(items, look.read(now)),
    () => undefined,
  );
  return undoSum(items, clock);
}
