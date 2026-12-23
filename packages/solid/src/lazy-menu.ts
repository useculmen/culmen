import { createSignal } from "solid-js";

export type MenuFocus = "first" | "last" | "popup";

export function createLazyMenu<Loaded extends object>(load: () => Promise<Loaded>) {
  const [open, setOpen] = createSignal<MenuFocus | null>(null);
  const [loaded, setLoaded] = createSignal<Loaded>();
  let loading = false;
  const start = () => {
    if (loading) return;
    loading = true;
    load().then(
      (part) => setLoaded(() => part),
      () => {
        loading = false;
        setOpen(null);
      },
    );
  };
  const show = (focus: MenuFocus) => {
    start();
    setOpen(focus);
  };
  return {
    open,
    loaded,
    close: () => setOpen(null),
    trigger: {
      "aria-haspopup": "menu",
      get "aria-expanded"() {
        return open() ? "true" : "false";
      },
      onPointerEnter: start,
      onFocusIn: start,
      onFocusOut: () => {
        if (!loaded()) setOpen(null);
      },
      onClick: (event: MouseEvent) => {
        if (open()) setOpen(null);
        else show(event.detail === 0 ? "first" : "popup");
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        show(event.key === "ArrowDown" ? "first" : "last");
      },
    } as const,
  };
}
