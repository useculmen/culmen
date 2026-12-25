import { createEffect } from "solid-js";

export const createMovedFocus = (order: () => unknown) =>
  createEffect(
    () => {
      order();
      return typeof document === "undefined" ? null : document.activeElement;
    },
    (focused) => {
      if (document.activeElement !== document.body || !(focused instanceof HTMLElement)) return;
      if (focused.isConnected) focused.focus({ preventScroll: true });
    },
  );
