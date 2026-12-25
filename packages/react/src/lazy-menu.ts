import { useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { ignoreHeldEnter } from "./menu/held-enter.ts";

export type MenuFocus = "first" | "last" | "popup";

export function useLazyMenu<Loaded extends object, Button extends HTMLElement>(
  button: RefObject<Button | null>,
  load: () => Promise<Loaded>,
) {
  const [open, setOpen] = useState<MenuFocus | null>(null);
  const [loaded, setLoaded] = useState<Loaded>();
  const [anchor, setAnchor] = useState<Button | null>(null);
  const loading = useRef(false);
  const start = () => {
    setAnchor(button.current);
    if (loading.current) return;
    loading.current = true;
    load().then(setLoaded, () => {
      loading.current = false;
      setOpen(null);
    });
  };
  const show = (focus: MenuFocus) => {
    start();
    setOpen(focus);
  };
  return {
    open,
    loaded: loaded && anchor ? { ...loaded, anchor } : undefined,
    close: () => setOpen(null),
    trigger: {
      "aria-expanded": open !== null,
      onPointerEnter: start,
      onFocus: start,
      onBlur: () => {
        if (!loaded) setOpen(null);
      },
      onClick: (event: MouseEvent) => {
        if (open) setOpen(null);
        else show(event.detail === 0 ? "first" : "popup");
      },
      onKeyDown: (event: KeyboardEvent) => {
        ignoreHeldEnter(event);
        if (event.defaultPrevented) return;
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        show(event.key === "ArrowDown" ? "first" : "last");
      },
    },
  };
}
