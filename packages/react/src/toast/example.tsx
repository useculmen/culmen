"use client";

import "@culmen/css/toast.css";
import { useState } from "react";
import { Button } from "../button/index.ts";
import { Toaster, toast, undoAction } from "./index.ts";

export function Example() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <Button
        disabled={sent}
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
