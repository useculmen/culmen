"use client";

import { useMemo } from "react";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import type { LiveRegionProps } from "./types.ts";

export function LiveRegion({
  politeness = "polite",
  topic,
  level = "brief",
  className,
  ref,
  ...rest
}: LiveRegionProps) {
  const own = useSpeaker<HTMLDivElement>(() => ({
    priority: politeness === "assertive" ? "now" : "next",
    level,
    topic,
  }));
  const attach = useMemo(() => mergeRefs(own, ref), [own, ref]);
  const isMuted = useHydrated();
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
