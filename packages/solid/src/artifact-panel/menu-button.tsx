import { omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createLazyMenu } from "../lazy-menu.ts";
import type { PanelMenuProps } from "./panel-menu.tsx";

export interface MenuButtonProps
  extends
    Pick<PanelMenuProps, "items" | "value" | "onPick">,
    Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "type"> {
  menuLabel: string;
}

export function MenuButton(props: MenuButtonProps) {
  const rest = omit(props, "items", "value", "onPick", "menuLabel");
  const menu = createLazyMenu(() => import("./panel-menu.tsx"));
  let button!: HTMLButtonElement;
  return (
    <>
      <button {...rest} {...menu.trigger} ref={button} type="button" />
      <Show when={menu.loaded()} keyed>
        {({ PanelMenu }) => (
          <PanelMenu
            anchor={button}
            label={props.menuLabel}
            items={props.items}
            value={props.value}
            open={menu.open()}
            onClose={menu.close}
            onPick={props.onPick}
          />
        )}
      </Show>
    </>
  );
}
