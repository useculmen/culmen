"use client";

import type { ReactNode } from "react";
import { Content, Root } from "../drawer/drawer.tsx";
import type { SidebarFinalFocus } from "./types.ts";

export interface NarrowDrawerProps {
  side: "left" | "right";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string;
  finalFocus: SidebarFinalFocus;
  children: ReactNode;
}

export function NarrowDrawer({
  side,
  open,
  onOpenChange,
  label,
  finalFocus,
  children,
}: NarrowDrawerProps) {
  return (
    <Root side={side} open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Content className="culmen-sidebar__drawer" aria-label={label} finalFocus={finalFocus}>
        {children}
      </Content>
    </Root>
  );
}
