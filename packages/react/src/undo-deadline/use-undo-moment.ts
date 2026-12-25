import { undoRefresh, undoTime, type UndoStatus } from "@culmen/core";
import { useCallback, useSyncExternalStore } from "react";
import { useKeptCallback } from "../use-kept.ts";

const second = 1000;
const minute = 60 * second;

const shownClock = (status: UndoStatus, until: number | undefined, now: number) => {
  const time = undoTime({ status, until, now });
  if (time === undefined) return undefined;
  if (time === "closed") return Math.max(until!, new Date(now).setHours(0, 0, 0, 0));
  const left = until! - now;
  return (
    until! - (time === "soon" ? Math.ceil(left / second) * second : left - (left % minute) + 1)
  );
};

export function useUndoMoment(status: UndoStatus, until: number | undefined, now: () => number) {
  const readNow = useKeptCallback(now);
  const subscribe = useCallback(
    (listener: () => void) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wait = () => {
        const refresh = undoRefresh({ status, until, now: readNow() });
        if (refresh === undefined) return;
        timer = setTimeout(() => {
          listener();
          wait();
        }, refresh);
      };
      wait();
      return () => clearTimeout(timer);
    },
    [status, until, readNow],
  );
  const clock = useSyncExternalStore(
    subscribe,
    () => shownClock(status, until, now()),
    () => undefined,
  );
  return { status, until, now: clock };
}
