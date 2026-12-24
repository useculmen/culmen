"use client";

import { createMenuController } from "@ui-sdk/react/menu";
import { useEffect, useState } from "react";
import { ignoreHeldEnter } from "./held-enter.ts";
import { Content, Item, Root } from "./menu.tsx";
import type { ActionListProps } from "./types.ts";

export function ActionList({ anchor, label, items, focus, onClose }: ActionListProps) {
  const [controller] = useState(() => createMenuController());
  useEffect(() => {
    if (focus) void controller.open({ focus });
    else controller.close();
  }, [controller, focus]);
  return (
    <Root controller={controller} onOpenChange={(open) => !open && onClose()}>
      <Content
        onKeyDown={ignoreHeldEnter}
        anchor={anchor}
        align="end"
        aria-label={label}
        finalFocus={() => anchor}
      >
        {items.map((item) => (
          <Item
            key={item.id}
            {...(item.icon === undefined ? {} : { icon: item.icon })}
            disabled={item.disabled ?? false}
            onSelect={(event) => item.onSelect(event, anchor)}
          >
            {item.label}
          </Item>
        ))}
      </Content>
    </Root>
  );
}
