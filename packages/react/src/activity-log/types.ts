import type { ActivityEntry, ChangeDetails } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface ActivityLogProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  entries: readonly ActivityEntry[];
  now?: (() => number) | undefined;
  onUndo?: ((entry: ActivityEntry, details: ChangeDetails<"undo-press">) => void) | undefined;
  onExtend?: ((entry: ActivityEntry, details: ChangeDetails<"extend-press">) => void) | undefined;
}
