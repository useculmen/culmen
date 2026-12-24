import { shortcuts as registry } from "@ui-sdk/react/shortcuts";
import { useState, useSyncExternalStore } from "react";
import type { ShortcutListEntry } from "./types.ts";

type Entries = readonly ShortcutListEntry[];

const none: Entries = [];

const readRegistry = (): Entries =>
  registry
    .list()
    .flatMap(({ description, hint }) => (description === undefined ? [] : [{ description, hint }]));

const isSame = (one: ShortcutListEntry, other: ShortcutListEntry | undefined) =>
  one.hint === other?.hint && one.description === other.description;

const withAdded = (entries: Entries, found: Entries) => {
  const added = found.filter((entry) => !entries.some((known) => isSame(known, entry)));
  return added.length === 0 ? entries : [...entries, ...added];
};

const createView = () => {
  let list: HTMLElement | null = null;
  let entries: Entries | undefined;
  const get = () => (entries ??= readRegistry());
  const readAgain = () => {
    const known = get();
    const found = readRegistry();
    const isSameList =
      found.length === known.length && found.every((entry, index) => isSame(entry, known[index]));
    if (list?.closest('[aria-modal="true"]')) entries = withAdded(known, found);
    else if (!isSameList) entries = found;
  };
  const subscribe = (redraw: () => void) => {
    let isActive = true;
    queueMicrotask(() => {
      if (!isActive) return;
      readAgain();
      redraw();
    });
    return () => {
      isActive = false;
    };
  };
  const attach = (element: HTMLElement | null) => {
    list = element;
  };
  return { get, subscribe, attach };
};

const readOnServer = () => none;

export function useRegisteredShortcuts() {
  const [view] = useState(createView);
  const shortcuts = useSyncExternalStore(view.subscribe, view.get, readOnServer);
  return { shortcuts, attach: view.attach };
}
