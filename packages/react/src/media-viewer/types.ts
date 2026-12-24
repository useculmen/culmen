import type { ChangeDetails, MediaItem } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface MediaViewerProps extends Omit<
  ComponentPropsWithRef<"div">,
  "role" | "children" | "defaultValue"
> {
  "aria-label": string;
  items: readonly MediaItem[];
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((id: string, details: ChangeDetails) => void) | undefined;
  actions?: ((item: MediaItem) => ReactNode) | undefined;
}
