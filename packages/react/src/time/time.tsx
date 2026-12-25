"use client";

import { useSyncExternalStore } from "react";
import { followsClock, subscribeClock, timeView } from "@culmen/core";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import type { TimeProps } from "./types.ts";

const noClock = () => () => {};

export function Time({ value, format = "date", timeZone, className, ...rest }: TimeProps) {
  const { locale } = useMessages({});
  const isHydrated = useHydrated();
  const follows = followsClock(format);
  const options = { format, locale, timeZone };
  const text = useSyncExternalStore(
    follows ? subscribeClock : noClock,
    () => timeView(value, { ...options, isLocal: true })?.text,
    () => timeView(value, { ...options, isLocal: false })?.text,
  );
  const view = timeView(value, { ...options, isLocal: isHydrated });
  if (!view) return null;
  return (
    <time
      key={String(isHydrated)}
      title={view.title}
      {...rest}
      className={classes("culmen-time", className)}
      dateTime={view.dateTime}
      aria-live={follows ? "off" : undefined}
      suppressHydrationWarning
    >
      {text}
    </time>
  );
}
