"use client";

import { announce, muteLiveRegion, type ActivityEntry } from "@culmen/core";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useKeptItems, type KeptItem } from "./kept-items.ts";
import { mergeRefs } from "../refs.ts";
import type { ActivityLogProps } from "./types.ts";

const Entry = memo(
  ({ entry: { title, detail, time, tone = "neutral" } }: { entry: ActivityEntry }) => (
    <li className="culmen-activity-log__entry" data-tone={tone}>
      <span className="culmen-activity-log__marker" aria-hidden="true" />
      <span className="culmen-activity-log__title">{title}</span>
      {time && (
        <span className="culmen-activity-log__time">
          {time}
          <span className="culmen-activity-log__gap">{",\u00a0"}</span>
        </span>
      )}
      {detail && <span className="culmen-activity-log__detail">{detail}</span>}
    </li>
  ),
);

export function ActivityLog({ entries, className, ref, ...rest }: ActivityLogProps) {
  const kept = useKeptItems(entries);
  const root = useRef<HTMLDivElement>(null);
  const known = useRef<readonly KeptItem<ActivityEntry>[]>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  useLayoutEffect(() => void muteLiveRegion(root.current!), []);
  useLayoutEffect(() => {
    const from = root.current!;
    const last = new Set(known.current ?? kept);
    known.current = kept;
    for (const { item } of kept.slice(kept.findLastIndex((entry) => last.has(entry)) + 1)) {
      const text = item.detail ? `${item.title}, ${item.detail}` : item.title;
      if (item.tone === "danger") announce(text, { from });
      else announce(text, { priority: "whenever", topic: from, from });
    }
  }, [kept]);
  return (
    <div {...rest} ref={attach} className={classes("culmen-activity-log", className)} role="log">
      <ol className="culmen-activity-log__entries">
        {kept.map(({ key, item }) => (
          <Entry key={key} entry={item} />
        ))}
      </ol>
    </div>
  );
}
