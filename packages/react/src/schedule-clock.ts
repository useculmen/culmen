import { clockOf, readTime } from "@culmen/core/engines/time";
import { useSyncExternalStore } from "react";

export interface ClockProps {
  now: string | undefined;
  timeZone: string;
}

const minute = 60_000;

const everyMinute = (listener: () => void) => {
  const timer = setInterval(listener, minute);
  return () => clearInterval(timer);
};

const never = () => () => {};

const startOfMinute = () => Math.floor(Date.now() / minute) * minute;

export const todayOf = ({ now, timeZone }: ClockProps) => {
  const time = now === undefined ? Date.now() : readTime(now, { timeZone });
  return time === undefined ? undefined : clockOf(time, { timeZone }).date;
};

export const useNow = ({ now, timeZone }: ClockProps) => {
  const time = now === undefined ? undefined : readTime(now, { timeZone });
  return useSyncExternalStore(
    now === undefined ? everyMinute : never,
    now === undefined ? startOfMinute : () => time,
    () => time,
  );
};

export const useToday = (clock: ClockProps) =>
  useSyncExternalStore(
    clock.now === undefined ? everyMinute : never,
    () => todayOf(clock),
    () => (clock.now === undefined ? undefined : todayOf(clock)),
  );
