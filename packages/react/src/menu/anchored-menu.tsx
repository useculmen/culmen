"use client";

import { createMenuController } from "@ui-sdk/react/menu";
import { useEffect, useState } from "react";
import type { MenuFocus } from "../lazy-menu.ts";
import { ignoreHeldEnter } from "./held-enter.ts";
import { Content, Root } from "./menu.tsx";
import type { MenuContentProps } from "./types.ts";

export interface AnchoredMenuProps extends Omit<MenuContentProps, "anchor" | "onKeyDown"> {
  anchor: HTMLElement | { x: number; y: number };
  focus: MenuFocus | null;
  onClose: () => void;
}

export function AnchoredMenu({ anchor, focus, onClose, finalFocus, ...rest }: AnchoredMenuProps) {
  const [controller] = useState(() => createMenuController());
  useEffect(() => {
    if (!focus) {
      controller.close();
      return undefined;
    }
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) void controller.open({ focus });
    });
    return () => {
      isMounted = false;
    };
  }, [controller, focus]);
  return (
    <Root controller={controller} onOpenChange={(open) => !open && onClose()}>
      <Content
        {...rest}
        anchor={anchor}
        onKeyDown={ignoreHeldEnter}
        finalFocus={finalFocus ?? (() => (anchor instanceof HTMLElement ? anchor : null))}
      />
    </Root>
  );
}
