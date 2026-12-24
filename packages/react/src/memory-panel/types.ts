import type { ChangeDetails, MemoryRow } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export type Saving = void | Promise<void>;

export interface MemoryPanelProps extends Omit<
  ComponentPropsWithRef<"section">,
  "title" | "children"
> {
  items: readonly MemoryRow[];
  title?: string | undefined;
  remembering?: boolean | undefined;
  defaultRemembering?: boolean | undefined;
  onRememberingChange?: ((remembering: boolean, details: ChangeDetails) => void) | undefined;
  onAdd?: ((text: string, details: ChangeDetails<"add-press">) => Saving) | undefined;
  onEdit?: ((id: string, text: string, details: ChangeDetails<"edit-press">) => Saving) | undefined;
  onForget?: ((id: string, details: ChangeDetails<"forget-press">) => void) | undefined;
}
