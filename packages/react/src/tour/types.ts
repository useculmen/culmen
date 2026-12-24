import type { ChangeDetails } from "@culmen/core";
import type { ReactNode } from "react";
import type { PopoverSide } from "../popover/types.ts";

export interface TourStep {
  target?: string | (() => HTMLElement | null | undefined) | undefined;
  title: ReactNode;
  description: ReactNode;
  side?: PopoverSide | undefined;
}

export interface TourProps {
  className?: string | undefined;
  steps: readonly TourStep[];
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  step?: number | undefined;
  defaultStep?: number | undefined;
  onStepChange?: ((step: number, details: ChangeDetails) => void) | undefined;
}

export interface TourCardProps {
  className: string | undefined;
  open: boolean;
  step: TourStep;
  index: number;
  total: number;
  onStep: (next: number, reason: string, event: Event) => void;
  onClose: (reason: string, event: Event) => void;
}
