import type { ChangeDetails, TocItem } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface TableOfContentsProps extends Omit<ComponentPropsWithRef<"nav">, "children"> {
  items: readonly TocItem[];
  current?: string | null | undefined;
  defaultCurrent?: string | null | undefined;
  onCurrentChange?:
    | ((id: string | null, details: ChangeDetails<"scroll" | "item-press">) => void)
    | undefined;
}
