"use client";

import { announce, muteLiveRegion, type ActivityEntry } from "@culmen/core";
import { memo, useId, useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useKeptItems, type KeptItem } from "./kept-items.ts";
import { mergeRefs } from "../refs.ts";
import { UndoDeadline } from "../undo-deadline/undo-deadline.tsx";
import { useKeptCallback } from "../use-kept.ts";
import type { ActivityLogProps } from "./types.ts";

interface EntryProps {
  entry: ActivityEntry;
  now: () => number;
  onUndo: NonNullable<ActivityLogProps["onUndo"]>;
  onExtend: ActivityLogProps["onExtend"];
}

const Entry = memo(function Entry({ entry, now, onUndo, onExtend }: EntryProps) {
  const { title, description, time, tone = "neutral", undo } = entry;
  const titleId = useId();
  return (
    <li className="culmen-activity-log__entry" data-tone={tone}>
      <span className="culmen-activity-log__marker" aria-hidden="true" />
      <span className="culmen-activity-log__title" id={undo && titleId}>
        {title}
      </span>
      {time && (
        <span className="culmen-activity-log__time">
          {time}
          <span className="culmen-activity-log__gap">{",\u00a0"}</span>
        </span>
      )}
      {description && <span className="culmen-activity-log__description">{description}</span>}
      {undo && (
        <UndoDeadline
          className="culmen-activity-log__undo"
          aria-labelledby={titleId}
          {...undo}
          now={now}
          onUndo={(_, details) => onUndo(entry, details)}
          onExtend={onExtend && ((_, details) => onExtend(entry, details))}
        />
      )}
    </li>
  );
});

const keyOf = ({ key, item }: KeptItem<ActivityEntry>) =>
  item.id === undefined ? `kept-${key}` : `id-${item.id}`;

export function ActivityLog({
  entries,
  now = Date.now,
  onUndo,
  onExtend,
  className,
  ref,
  ...rest
}: ActivityLogProps) {
  const kept = useKeptItems(entries);
  const root = useRef<HTMLDivElement>(null);
  const known = useRef<ReadonlySet<string>>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const readNow = useKeptCallback(now);
  const undo = useKeptCallback<EntryProps["onUndo"]>((entry, details) => onUndo?.(entry, details));
  const extend = useKeptCallback<NonNullable<EntryProps["onExtend"]>>((entry, details) =>
    onExtend?.(entry, details),
  );
  useLayoutEffect(() => void muteLiveRegion(root.current!), []);
  useLayoutEffect(() => {
    const from = root.current!;
    const last = known.current ?? new Set(kept.map(keyOf));
    known.current = new Set(kept.map(keyOf));
    for (const { item } of kept.slice(kept.findLastIndex((entry) => last.has(keyOf(entry))) + 1)) {
      const text = item.description ? `${item.title}, ${item.description}` : item.title;
      if (item.tone === "danger") announce(text, { from });
      else announce(text, { priority: "whenever", topic: from, from });
    }
  }, [kept]);
  return (
    <div {...rest} ref={attach} className={classes("culmen-activity-log", className)} role="log">
      <ol className="culmen-activity-log__entries">
        {kept.map((entry) => (
          <Entry
            key={keyOf(entry)}
            entry={entry.item}
            now={readNow}
            onUndo={undo}
            onExtend={onExtend && extend}
          />
        ))}
      </ol>
    </div>
  );
}
