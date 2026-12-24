import "@culmen/css/toast.css";
import { createSignal } from "solid-js";
import { Button } from "../button/button.tsx";
import { Toaster, toast, undoAction } from "./toast.tsx";

export function Example() {
  const [sent, setSent] = createSignal(false);
  return (
    <>
      <Button
        disabled={sent()}
        onClick={() => {
          setSent(true);
          toast.success("Message sent", {
            description: "Delivered to 3 people.",
            action: undoAction({ label: "Undo", onAction: () => setSent(false) }),
          });
        }}
      >
        Send message
      </Button>
      <Toaster side="bottom" align="end" />
    </>
  );
}
