"use client";

import { announceChanges, type SpeechOptions } from "@culmen/core";
import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { mergeRefs } from "../refs.ts";
import type { LiveRegionProps } from "./types.ts";

export function LiveRegion({
  politeness = "polite",
  topic,
  level = "brief",
  className,
  ref,
  ...rest
}: LiveRegionProps) {
  const own = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(own, ref), [ref]);
  const isMuted = useHydrated();
  const options = useEffectEvent((): SpeechOptions => ({
    priority: politeness === "assertive" ? "now" : "next",
    level,
    topic,
  }));
  useLayoutEffect(() => announceChanges(own.current!, () => options()), []);
  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-live-region", className)}
      aria-atomic="true"
      aria-live={isMuted ? "off" : politeness}
    />
  );
}
