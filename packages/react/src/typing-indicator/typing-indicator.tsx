"use client";

import { createTypingAnnouncer, describeTyping, typingIndicatorMessages } from "@culmen/core";
import { useLayoutEffect, useState } from "react";
import { classes } from "../classes.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { TypingIndicatorProps } from "./types.ts";

export function TypingIndicator({ names, className, ...rest }: TypingIndicatorProps) {
  const { locale, t } = useMessages(typingIndicatorMessages);
  const [announcement, setAnnouncement] = useState("");
  const [announcer] = useState(() => createTypingAnnouncer(setAnnouncement));
  const label = describeTyping(names, t, locale);
  useLayoutEffect(() => announcer.update(label), [announcer, label]);
  useLayoutEffect(() => announcer.dispose, [announcer]);
  return (
    <div {...rest} className={classes("culmen-typing-indicator", className)}>
      {label && (
        <>
          <span className="culmen-typing-indicator__dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="culmen-typing-indicator__label">{label}</span>
        </>
      )}
      <LiveRegion>{announcement}</LiveRegion>
    </div>
  );
}
