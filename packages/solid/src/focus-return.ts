import { createEffect } from "solid-js";

export function createFocusReturn(
  root: () => HTMLElement,
  change: () => unknown,
  target: () => HTMLElement,
) {
  let focused: HTMLElement | undefined;
  createEffect(change, () => {
    const last = focused;
    queueMicrotask(() => {
      const active = document.activeElement;
      const isStuck = root().contains(active) && !!active?.closest("[inert]");
      const isLost =
        active === document.body && !!last && (!last.isConnected || !!last.closest("[inert]"));
      if (isStuck || isLost) target().focus({ preventScroll: true });
    });
  });
  return {
    enter: (event: FocusEvent) => {
      focused = event.target as HTMLElement;
    },
    leave: () => {
      const last = focused;
      queueMicrotask(() => {
        if (last === focused && last?.isConnected && document.hasFocus()) {
          if (document.activeElement !== last) focused = undefined;
        }
      });
    },
  };
}
