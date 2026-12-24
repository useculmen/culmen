import type { ChangeDetails, UndoItem, UndoState } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface UndoDeadlineProps
  extends UndoState, Omit<ComponentPropsWithRef<"div">, "children"> {
  items?: readonly UndoItem[] | undefined;
  label?: string | undefined;
  now?: (() => number) | undefined;
  onUndo?: ((ids: readonly string[], details: ChangeDetails<"undo-press">) => void) | undefined;
  onExtend?: ((ids: readonly string[], details: ChangeDetails<"extend-press">) => void) | undefined;
}
