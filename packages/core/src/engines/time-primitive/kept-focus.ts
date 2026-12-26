import { keepFocus } from "@ui-sdk/core";

export interface KeptFocusOptions {
  element: (part: string) => HTMLElement | undefined;
  eventOf: (part: string) => string | undefined;
  target: (event: string | undefined) => HTMLElement | undefined;
}

export const spanIn = (
  root: ParentNode | null | undefined,
  part: string | undefined,
): HTMLElement | undefined =>
  [...(root?.querySelectorAll<HTMLElement>("[data-span-id]") ?? [])].find(
    ({ dataset }) => dataset["spanId"] === part,
  );

export const createKeptFocus = ({ element, eventOf, target }: KeptFocusOptions) => {
  let last: { part: string; event: string | undefined } | undefined;
  return {
    noteFocus: ({ target: focused }: FocusEvent) => {
      const part =
        focused instanceof Element
          ? focused.closest<HTMLElement>("[data-span-id]")?.dataset["spanId"]
          : undefined;
      last = part === undefined ? undefined : { part, event: eventOf(part) };
    },
    noteBlur: ({ target: left }: FocusEvent) =>
      queueMicrotask(() => {
        if (left instanceof Element && left.isConnected) last = undefined;
      }),
    restore: () => {
      const isLost = document.activeElement === document.body;
      if (!last || (element(last.part)?.isConnected && !isLost)) return;
      const { event } = last;
      last = undefined;
      keepFocus(() => target(event));
    },
  };
};

export type KeptFocus = ReturnType<typeof createKeptFocus>;
