import type { SpecProps } from "@culmen/core";
import type { ListChangeDetails, ListMove } from "@culmen/core/engines/reorder";
import type spec from "@culmen/core/specs/reorder-list";
import type { ComponentProps, ReactNode } from "react";

export type { ListChangeDetails, ListMove };

type ReorderListSpecProps = SpecProps<typeof spec>;

export interface ReorderListItem {
  id: string;
  label: string;
}

export interface ReorderListProps<T extends ReorderListItem>
  extends
    ReorderListSpecProps,
    Omit<ComponentProps<"div">, "children" | keyof ReorderListSpecProps> {
  items?: readonly T[] | undefined;
  defaultItems?: readonly T[] | undefined;
  onItemsChange?: ((items: T[], details: ListChangeDetails) => void) | undefined;
  children?: ((item: T) => ReactNode) | undefined;
}
