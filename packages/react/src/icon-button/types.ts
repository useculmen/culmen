import type { IconSource } from "@culmen/icons";
import type { ButtonProps } from "../button/types.ts";
import type { TooltipSide } from "../tooltip/types.ts";

export interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "aria-label" | "startIcon" | "endIcon"
> {
  icon: IconSource;
  "aria-label": string;
  tooltip?: string | false;
}

export interface HintPlacement {
  side?: TooltipSide;
  sideOffset?: number;
}

export interface IconTooltipProps extends HintPlacement {
  anchor: HTMLElement;
  open: boolean;
  onClose: () => void;
  text: string;
}
