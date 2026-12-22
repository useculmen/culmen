import type { IconSource } from "@culmen/icons";
import type { ButtonProps } from "../button/types.ts";

export interface IconButtonProps extends Omit<
  ButtonProps,
  "children" | "aria-label" | "startIcon" | "endIcon"
> {
  icon: IconSource;
  "aria-label": string;
  tooltip?: string | false;
}

export interface IconTooltipProps {
  anchor: HTMLElement;
  open: boolean;
  onClose: () => void;
  text: string;
}
