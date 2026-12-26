"use client";

import { tableOfContentsMessages, watchHeadings } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { memo, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { TableOfContentsProps } from "./types.ts";

const ContentsLink = memo(function ContentsLink({
  id,
  label,
  level,
  isCurrent,
}: {
  id: string;
  label: string;
  level: number;
  isCurrent: boolean;
}) {
  return (
    <li className="culmen-table-of-contents__item">
      <a
        className="culmen-table-of-contents__link"
        href={`#${id}`}
        aria-current={isCurrent ? "location" : undefined}
        data-level={level}
      >
        {label}
      </a>
    </li>
  );
});

export function TableOfContents({
  items,
  current: given,
  defaultCurrent = null,
  onCurrentChange,
  className,
  ...rest
}: TableOfContentsProps) {
  const { t } = useMessages(tableOfContentsMessages);
  const [own, setOwn] = useState(defaultCurrent);
  const current = given === undefined ? own : given;
  const written = JSON.stringify(items.map(({ id }) => id));
  const ids = useMemo(() => JSON.parse(written) as string[], [written]);
  const change = useEffectEvent((id: string | null, event?: Event) => {
    const details = changeFrom(event ? "item-press" : "scroll", event);
    onCurrentChange?.(id, details);
    if (!details.canceled) setOwn(id);
  });
  const shown = useEffectEvent(() => current);
  const watcher = useRef<ReturnType<typeof watchHeadings>>(null);
  useEffect(() => {
    if (!watcher.current)
      watcher.current = watchHeadings(
        (id, event) => change(id, event),
        () => shown(),
      );
    watcher.current.follow(ids);
  }, [ids]);
  useEffect(() => () => watcher.current?.stop(), []);
  return (
    <nav
      aria-label={t("tableOfContents.label")}
      {...rest}
      className={classes("culmen-table-of-contents", className)}
    >
      <ol className="culmen-table-of-contents__list">
        {items.map(({ id, label, level = 1 }) => (
          <ContentsLink key={id} id={id} label={label} level={level} isCurrent={id === current} />
        ))}
      </ol>
    </nav>
  );
}
