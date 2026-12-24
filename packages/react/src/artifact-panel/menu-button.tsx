"use client";

import { useRef, type ComponentProps } from "react";
import { useLazyMenu } from "../lazy-menu.ts";
import type { PanelMenuProps } from "./types.ts";

export interface MenuButtonProps
  extends
    Pick<PanelMenuProps, "items" | "value" | "onPick">,
    Omit<ComponentProps<"button">, "value" | "type" | "ref"> {
  menuLabel: string;
}

const loadPanelMenu = () => import("./panel-menu.tsx");

export function MenuButton({ items, value, onPick, menuLabel, ...rest }: MenuButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadPanelMenu);
  return (
    <>
      <button {...rest} {...trigger} ref={button} type="button" aria-haspopup="menu" />
      {loaded && (
        <loaded.PanelMenu
          anchor={loaded.anchor}
          label={menuLabel}
          items={items}
          value={value}
          focus={open}
          onClose={close}
          onPick={onPick}
        />
      )}
    </>
  );
}
