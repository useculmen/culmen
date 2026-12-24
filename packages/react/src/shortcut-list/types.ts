import type { ComponentPropsWithRef } from "react";

export interface ShortcutListEntry {
  description: string;
  hint: string;
}

export interface ShortcutListProps extends Omit<ComponentPropsWithRef<"dl">, "children"> {
  shortcuts?: readonly ShortcutListEntry[];
}
