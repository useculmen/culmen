import { createEffect, createMemo, createSignal, flush, onCleanup, Show, untrack } from "solid-js";
import { watchHint } from "@culmen/core/controls";
import type { IconTooltip, HintPlacement } from "./icon-tooltip.tsx";

export function createHint(text: () => string | undefined, placement: HintPlacement = {}) {
  const [hint, setHint] = createSignal<{ Tip: typeof IconTooltip; anchor: HTMLElement }>();
  const [open, setOpen] = createSignal(false);
  const label = createMemo(text);
  const isOff = () => label() === undefined;
  let wanted = false;
  let loaded = false;
  let unwatch: (() => void) | undefined;
  onCleanup(() => {
    wanted = false;
    unwatch?.();
  });
  createEffect(isOff, (off) => {
    if (!off) return;
    wanted = false;
    setOpen(false);
  });
  const show = (anchor: HTMLElement, shown: boolean) => {
    wanted = shown && !untrack(isOff);
    if (!wanted || loaded) {
      setOpen(wanted);
      return wanted;
    }
    void import("./icon-tooltip.tsx").then(({ IconTooltip: Tip }) => {
      if (!wanted) return;
      loaded = true;
      setHint({ Tip, anchor });
      flush();
      setOpen(true);
    });
    return true;
  };
  const ref = (anchor: HTMLElement) => {
    unwatch = watchHint(anchor, (shown) => show(anchor, shown));
  };
  const view = () => (
    <Show when={!isOff() && hint()} keyed>
      {({ Tip, anchor }) => (
        <Tip
          {...placement}
          anchor={anchor}
          open={open()}
          onClose={() => setOpen(false)}
          text={label() ?? ""}
        />
      )}
    </Show>
  );
  return { ref, view };
}
