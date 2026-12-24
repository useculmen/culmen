import "@culmen/css/undo-deadline.css";
import type { UndoState } from "@culmen/core";
import { createSignal } from "solid-js";
import { UndoDeadline } from "./undo-deadline.tsx";

const undoRefund = async () => ({ ok: true });

export function Example() {
  const [undo, setUndo] = createSignal<UndoState>({ until: Date.now() + 30 * 60_000 });
  const undoIt = async () => {
    setUndo((last) => ({ ...last, status: "running" }));
    const { ok } = await undoRefund();
    setUndo((last) => ({ ...last, status: ok ? "done" : "failed" }));
  };
  return (
    <UndoDeadline aria-label="Refund of order 1042" {...undo()} onUndo={() => void undoIt()} />
  );
}
