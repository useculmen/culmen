import type { ChangeDetails } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { PopoverSide } from "../popover/types.ts";

export interface CoachmarkProps extends Omit<ComponentPropsWithRef<"span">, "children" | "title"> {
  className?: string | undefined;
  children: ReactNode;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  label?: string | undefined;
  side?: PopoverSide | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  seen?: boolean | undefined;
  defaultSeen?: boolean | undefined;
  onSeenChange?: ((seen: boolean, details: ChangeDetails) => void) | undefined;
}

export interface CoachmarkCardProps {
  anchor: HTMLElement;
  dot: HTMLElement;
  open: boolean;
  title: string;
  description: ReactNode;
  actions: ReactNode;
  side: PopoverSide;
  nextFocus: () => HTMLElement | null;
  onClose: (reason: string, event: Event) => void;
}
