import { useLayoutEffect, useState, type FocusEvent, type RefObject } from "react";

function createFocusReturn() {
  let focused: HTMLElement | undefined;
  let shown: string | undefined;
  return {
    enter: (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.target)) focused = event.target;
    },
    leave: () => {
      const last = focused;
      queueMicrotask(() => {
        if (last !== focused || !last?.isConnected || !document.hasFocus()) return;
        if (document.activeElement !== last) focused = undefined;
      });
    },
    restore: (change: string, root: HTMLElement, target: HTMLElement) => {
      if (change === shown) return;
      shown = change;
      const last = focused;
      queueMicrotask(() => {
        const active = document.activeElement;
        const isStuck = root.contains(active) && !!active?.closest("[inert]");
        const isLost =
          active === document.body && !!last && (!last.isConnected || !!last.closest("[inert]"));
        if (isStuck || isLost) target.focus({ preventScroll: true });
      });
    },
  };
}

export function useFocusReturn(
  root: RefObject<HTMLElement | null>,
  change: string,
  target: RefObject<HTMLElement | null>,
) {
  const [focus] = useState(createFocusReturn);
  useLayoutEffect(
    () => focus.restore(change, root.current!, target.current!),
    [focus, change, root, target],
  );
  return focus;
}
