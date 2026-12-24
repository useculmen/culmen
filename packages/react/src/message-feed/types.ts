import type { MessageTime } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface MessageFeedProps<T> extends Omit<
  ComponentPropsWithRef<"div">,
  "role" | "children"
> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: T, previous: T | undefined) => ReactNode;
  time?: ((item: T) => MessageTime) | undefined;
  unreadFrom?: string | undefined;
  jumpTo?: string | undefined;
  onJump?: ((key: string) => void) | undefined;
  onStartReached?: (() => void) | undefined;
  loading?: boolean | undefined;
  loadFailed?: boolean | undefined;
  describe?: ((item: T) => string | undefined) | undefined;
  announce?: boolean | undefined;
  estimateSize?: number | undefined;
  overscan?: number | undefined;
  jumpLabel?: string | undefined;
  connection?: RunConnection | undefined;
}
