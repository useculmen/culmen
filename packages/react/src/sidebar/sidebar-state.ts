"use client";

import { createChange, type ChangeDetails } from "@culmen/core";
import { createContext, use } from "react";
import type {
  SidebarCollapsible,
  SidebarFinalFocus,
  SidebarProviderProps,
  SidebarState,
} from "./types.ts";

interface ProviderState extends Omit<SidebarState, "toggle"> {
  toggle: (details?: ChangeDetails) => void;
  finalFocus: SidebarFinalFocus;
  panelId: string;
  shortcut: string | null;
}

interface Current extends Pick<SidebarState, "open" | "narrow" | "openNarrow"> {
  onOpenChange: SidebarProviderProps["onOpenChange"];
}

export function createSidebarActions(
  show: (open: boolean) => void,
  showNarrow: (open: boolean) => void,
) {
  let current: Current = { open: true, narrow: false, openNarrow: false, onOpenChange: undefined };
  let requests = 0;
  let focusNext: SidebarFinalFocus | undefined;

  const setOpen: SidebarState["setOpen"] = (next, details = createChange("imperative")) => {
    const request = ++requests;
    current.onOpenChange?.(next, details);
    if (!details.canceled && request === requests) show(next);
  };
  const setOpenNarrow: SidebarState["setOpenNarrow"] = (next, focus) => {
    focusNext = next ? undefined : (focus ?? focusNext);
    showNarrow(next);
  };
  return {
    follow: (next: Current) => {
      current = next;
    },
    actions: {
      setOpen,
      setOpenNarrow,
      toggle: (details?: ChangeDetails) =>
        current.narrow ? setOpenNarrow(!current.openNarrow) : setOpen(!current.open, details),
      finalFocus: () => focusNext?.() ?? null,
    },
  };
}

export const ProviderContext = createContext<ProviderState | null>(null);

export const CollapsibleContext = createContext<SidebarCollapsible>("offcanvas");

export function useProvider(part: string) {
  const state = use(ProviderContext);
  if (!state) throw new Error(`${part} must be used inside Sidebar.Provider.`);
  return state;
}

export function useSidebar(): SidebarState {
  const { open, setOpen, narrow, openNarrow, setOpenNarrow, toggle } = useProvider("useSidebar");
  return { open, setOpen, narrow, openNarrow, setOpenNarrow, toggle: () => toggle() };
}
