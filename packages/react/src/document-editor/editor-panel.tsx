"use client";

import { createPopoverController } from "@ui-sdk/react/popover";
import { useEffect, useState, type ReactNode } from "react";
import { Popover } from "../popover/index.ts";

export interface EditorPanelProps {
  anchor: HTMLElement;
  open: boolean;
  finalFocus: () => HTMLElement | null;
  onClose: () => void;
}

export function EditorPanel({
  anchor,
  open,
  finalFocus,
  onClose,
  label,
  children,
}: EditorPanelProps & { label: string; children: ReactNode }) {
  const [controller] = useState(() => createPopoverController());
  useEffect(() => {
    if (!open) {
      controller.close();
      return undefined;
    }
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) void controller.open();
    });
    return () => {
      isMounted = false;
    };
  }, [controller, open]);
  return (
    <Popover.Root controller={controller} onOpenChange={(next) => !next && onClose()}>
      <Popover.Content
        anchor={anchor}
        align="start"
        aria-label={label}
        initialFocus="input:not([type=file])"
        finalFocus={finalFocus}
      >
        {children}
      </Popover.Content>
    </Popover.Root>
  );
}
