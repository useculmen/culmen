import type { ReactNode } from "react";
import type { IconButtonProps } from "../icon-button/types.ts";

export interface CopyButtonProps extends Omit<
  IconButtonProps,
  "icon" | "aria-label" | "children" | "type"
> {
  value: string;
  label?: string | undefined;
  copiedLabel?: string | undefined;
  children?: ReactNode;
  onCopied?: (value: string) => void;
}

export interface CopyControlProps extends Omit<CopyButtonProps, "value"> {
  value: string | (() => string);
  isStreamed?: boolean;
  onStatus: (text: string, isRefused: boolean, button: HTMLButtonElement) => void;
}
