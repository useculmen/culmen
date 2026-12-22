import { createSignal, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { PanelMenu, PanelMenuFocus, PanelMenuProps } from "./panel-menu.tsx";

export interface MenuButtonProps
  extends
    Pick<PanelMenuProps, "items" | "value" | "onPick">,
    Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "type"> {
  menuLabel: string;
}

export function MenuButton(props: MenuButtonProps) {
  const rest = omit(props, "items", "value", "onPick", "menuLabel");
  const [open, setOpen] = createSignal<PanelMenuFocus | null>(null);
  const [loaded, setLoaded] = createSignal<{ Menu: typeof PanelMenu }>();
  let button!: HTMLButtonElement;
  let loading = false;
  const load = () => {
    if (loading) return;
    loading = true;
    import("./panel-menu.tsx").then(
      ({ PanelMenu: Menu }) => setLoaded({ Menu }),
      () => {
        loading = false;
        setOpen(null);
      },
    );
  };
  const show = (focus: PanelMenuFocus) => {
    load();
    setOpen(focus);
  };
  return (
    <>
      <button
        {...rest}
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open() ? "true" : "false"}
        onPointerEnter={load}
        onFocusIn={load}
        onFocusOut={() => {
          if (!loaded()) setOpen(null);
        }}
        onClick={(event) => {
          if (open()) setOpen(null);
          else show(event.detail === 0 ? "first" : "popup");
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show(event.key === "ArrowDown" ? "first" : "last");
        }}
      />
      <Show when={loaded()} keyed>
        {({ Menu }) => (
          <Menu
            anchor={button}
            label={props.menuLabel}
            items={props.items}
            value={props.value}
            open={open()}
            onClose={() => setOpen(null)}
            onPick={props.onPick}
          />
        )}
      </Show>
    </>
  );
}
