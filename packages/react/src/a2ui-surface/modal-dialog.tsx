"use client";

import type { ReactNode } from "react";
import { Dialog } from "../dialog/index.ts";

export interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string | undefined;
  children: ReactNode;
}

export function ModalDialog({ open, onOpenChange, label, children }: ModalDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content aria-label={label}>{children}</Dialog.Content>
    </Dialog.Root>
  );
}
