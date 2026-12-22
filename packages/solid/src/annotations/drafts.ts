import { createEffect, createSignal, flush, untrack } from "solid-js";
import {
  isDraftWaiting,
  settleDrafts,
  type Annotation,
  type AnnotationDraft,
  type ChangeDetails,
} from "@culmen/core";
import { changeFrom } from "../change.ts";

export type AddHandler<New> = (comment: New, details: ChangeDetails<"add-press">) => void;

export function createDrafts<About extends object>(
  items: () => readonly Annotation[],
  onAdd: () => AddHandler<About & { body: string }> | undefined,
  isSameTarget: (target: Annotation | About, about: About) => boolean,
) {
  const [drafts, setDrafts] = createSignal<readonly AnnotationDraft<About>[]>([]);
  const landed = new Map<number, string>();
  const forms = new Map<number, HTMLFormElement>();
  const openers = new Map<number, HTMLElement | null>();
  let last = 0;
  let known = untrack(items);

  const settle = (all: readonly AnnotationDraft<About>[]) => {
    const settled = settleDrafts(all, known, isSameTarget);
    for (const [key, id] of settled.landed) landed.set(key, id);
    return settled.drafts;
  };

  createEffect(items, (now) => {
    known = now;
    setDrafts(settle);
  });

  const change = (key: number, next: Partial<AnnotationDraft<About>>) =>
    setDrafts((all) => all.map((draft) => (draft.key === key ? { ...draft, ...next } : draft)));

  const focus = (key: number) => forms.get(key)?.querySelector("textarea")?.focus();

  return {
    drafts,
    landed,
    forms,
    focus,
    open: (about: About, opener: HTMLElement | null) => {
      const all = drafts();
      const same = all.find((draft) => !draft.sent && isSameTarget(draft.about, about));
      const blank = all.find((draft) => !draft.sent && draft.body.trim() === "");
      const key = (same ?? blank)?.key ?? (last += 1);
      if (!same && blank) change(key, { about });
      if (!same && !blank) setDrafts([...all, { key, about, body: "" }]);
      openers.set(key, opener);
      flush();
      focus(key);
    },
    write: (key: number, body: string) => change(key, { body, hasFailed: false }),
    send: (key: number, event: Event) => {
      const draft = drafts().find((other) => other.key === key);
      if (!draft) return;
      const body = draft.body.trim();
      if (body === "") return focus(key);
      if (isDraftWaiting(draft)) return;
      const seen = new Set(known.map(({ id }) => id));
      const details = changeFrom("add-press", event);
      onAdd()?.({ ...draft.about, body }, details);
      if (details.canceled) return;
      change(key, { sent: { body, seen }, hasFailed: false });
      setDrafts(settle);
    },
    discard: (key: number) => {
      setDrafts((all) => all.filter((draft) => draft.key !== key));
      flush();
      const opener = openers.get(key);
      openers.delete(key);
      if (opener?.isConnected) opener.focus();
    },
  };
}

export type Drafts<About extends object> = ReturnType<typeof createDrafts<About>>;
