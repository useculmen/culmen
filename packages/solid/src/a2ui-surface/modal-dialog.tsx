import type { JSX } from "@solidjs/web";
import { Dialog } from "../dialog/dialog.tsx";

export interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label: string | undefined;
  children: JSX.Element;
}

export function ModalDialog(props: ModalDialogProps) {
  return (
    <Dialog.Root open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      <Dialog.Content aria-label={props.label}>{props.children}</Dialog.Content>
    </Dialog.Root>
  );
}
