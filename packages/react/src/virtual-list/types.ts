import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/virtual-list";
import type { ComponentPropsWithRef, ReactNode } from "react";

type VirtualListSpecProps = SpecProps<typeof spec>;

export interface VirtualListProps<T>
  extends VirtualListSpecProps, Omit<ComponentPropsWithRef<"div">, "role" | "children"> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: T) => ReactNode;
  estimateSize?: number | undefined;
  overscan?: number | undefined;
  onStartReached?: (() => void) | undefined;
  onEndReached?: (() => void) | undefined;
}
