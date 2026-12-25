"use client";

import { moreHorizontalIcon } from "@culmen/icons";
import { useRef } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import type { ActionMenuProps } from "./types.ts";

const loadList = () => import("./action-list.tsx");

export function ActionMenu({
  icon = moreHorizontalIcon,
  align = "end",
  items,
  ...rest
}: ActionMenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadList);
  return (
    <>
      <IconButton
        size="sm"
        tooltip={false}
        {...rest}
        {...trigger}
        onPointerEnter={(event) => {
          rest.onPointerEnter?.(event);
          trigger.onPointerEnter();
        }}
        onFocus={(event) => {
          rest.onFocus?.(event);
          trigger.onFocus();
        }}
        onBlur={(event) => {
          rest.onBlur?.(event);
          trigger.onBlur();
        }}
        onKeyDown={(event) => {
          rest.onKeyDown?.(event);
          trigger.onKeyDown(event);
        }}
        ref={button}
        icon={icon}
        aria-haspopup="menu"
      />
      {loaded && (
        <loaded.ActionList
          anchor={loaded.anchor}
          label={rest["aria-label"]}
          align={align}
          items={items}
          focus={open}
          onClose={close}
        />
      )}
    </>
  );
}
