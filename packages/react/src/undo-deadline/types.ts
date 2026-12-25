import type { ChangeDetails, UndoState } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface UndoDeadlineProps
  extends UndoState, Omit<ComponentPropsWithRef<"div">, "children"> {
  label?: string | undefined;
  now?: (() => number) | undefined;
  onUndo?: ((details: ChangeDetails<"undo-press">) => void) | undefined;
  onExtend?: ((details: ChangeDetails<"extend-press">) => void) | undefined;
}
