"use client";

import { moreHorizontalIcon } from "@culmen/icons";
import { useRef, useState, type ComponentType } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { ignoreHeldEnter } from "./held-enter.ts";
import type { ActionListProps, ActionMenuProps } from "./types.ts";

interface Menu {
  List: ComponentType<ActionListProps>;
  anchor: HTMLButtonElement;
}

export function ActionMenu({ items, ...rest }: ActionMenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState<Menu>();
  const [focus, setFocus] = useState<ActionListProps["focus"]>(null);
  const load = () => {
    if (menu) return;
    import("./action-list.tsx").then(
      ({ ActionList }) => setMenu({ List: ActionList, anchor: button.current! }),
      () => setFocus(null),
    );
  };
  const show = (next: ActionListProps["focus"]) => {
    load();
    setFocus(next);
  };
  return (
    <>
      <IconButton
        size="sm"
        tooltip={false}
        {...rest}
        ref={button}
        icon={moreHorizontalIcon}
        aria-haspopup="menu"
        aria-expanded={focus !== null}
        onPointerEnter={load}
        onFocus={load}
        onBlur={() => !menu && setFocus(null)}
        onClick={(event) => {
          if (focus) setFocus(null);
          else show(event.detail === 0 ? "first" : "popup");
        }}
        onKeyDown={(event) => {
          ignoreHeldEnter(event);
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show(event.key === "ArrowDown" ? "first" : "last");
        }}
      />
      {menu && (
        <menu.List
          anchor={menu.anchor}
          label={rest["aria-label"]}
          items={items}
          focus={focus}
          onClose={() => setFocus(null)}
        />
      )}
    </>
  );
}
