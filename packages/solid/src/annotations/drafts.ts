import { createEffect, createSignal, flush, untrack } from "solid-js";
import { createAnnotationDrafts, type Annotation, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "../change.ts";

export type AddHandler<New> = (comment: New, details: ChangeDetails<"add-press">) => void;

export function createDrafts<About extends object>(
  items: () => readonly Annotation[],
  onAdd: () => AddHandler<About & { body: string }> | undefined,
  isSameTarget: (target: Annotation | About, about: About) => boolean,
) {
  const drafts = createAnnotationDrafts<About>({
    items: untrack(items),
    isSameTarget,
    draw: (change) => {
      change();
      flush();
    },
  });
  const [all, setAll] = createSignal(drafts.all());
  drafts.subscribe(() => setAll(drafts.all()));
  createEffect(items, drafts.settle);
  return {
    ...drafts,
    all,
    send: (key: number, event: Event) =>
      drafts.send(key, (comment) => {
        const details = changeFrom("add-press", event);
        onAdd()?.(comment, details);
        return !details.canceled;
      }),
  };
}

export type Drafts<About extends object> = ReturnType<typeof createDrafts<About>>;
