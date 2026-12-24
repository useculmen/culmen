"use client";

import { isFocusLost } from "@culmen/core/controls";
import { createMenuController } from "@ui-sdk/react/menu";
import { useEffect, useState } from "react";
import type { MenuFocus } from "../lazy-menu.ts";
import { ignoreHeldEnter } from "./held-enter.ts";
import { Content, Root } from "./menu.tsx";
import type { MenuContentProps } from "./types.ts";

export interface AnchoredMenuProps extends Omit<
  MenuContentProps,
  "anchor" | "onKeyDown" | "finalFocus"
> {
  anchor: HTMLElement | { x: number; y: number };
  focus: MenuFocus | null;
  finalFocus?: () => HTMLElement | null;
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
  const focusTarget = finalFocus ?? (() => (anchor instanceof HTMLElement ? anchor : null));
  return (
    <Root
      controller={controller}
      onOpenChange={(open) => !open && onClose()}
      onOpenChangeComplete={(open) => {
        if (!open && isFocusLost()) focusTarget()?.focus();
      }}
    >
      <Content {...rest} anchor={anchor} onKeyDown={ignoreHeldEnter} finalFocus={focusTarget} />
    </Root>
  );
}
