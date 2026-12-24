"use client";

import { useMemo } from "react";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import { useRegisteredShortcuts } from "./registered.ts";
import type { ShortcutListProps } from "./types.ts";

function List({
  shortcuts,
  className,
  ...rest
}: ShortcutListProps & Required<Pick<ShortcutListProps, "shortcuts">>) {
  return (
    <dl {...rest} className={classes("culmen-shortcut-list", className)}>
      {shortcuts.map(({ description, hint }, index) => (
        <div key={index} className="culmen-shortcut-list__item">
          <dt className="culmen-shortcut-list__description">{description}</dt>
          <dd className="culmen-shortcut-list__keys">
            <kbd className="culmen-kbd">{hint}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RegisteredList({ ref, ...rest }: Omit<ShortcutListProps, "shortcuts">) {
  const { shortcuts, attach } = useRegisteredShortcuts();
  const list = useMemo(() => mergeRefs<HTMLDListElement>(attach, ref), [attach, ref]);
  return <List {...rest} ref={list} shortcuts={shortcuts} />;
}

export function ShortcutList({ shortcuts, ...rest }: ShortcutListProps) {
  return shortcuts ? <List {...rest} shortcuts={shortcuts} /> : <RegisteredList {...rest} />;
}
