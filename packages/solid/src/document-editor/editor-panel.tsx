import { createEffect } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createPopoverController } from "@ui-sdk/solid/popover";
import { Popover } from "../popover/popover.tsx";

export interface EditorPanelProps {
  anchor: HTMLElement;
  open: boolean;
  finalFocus: () => HTMLElement | null;
  onClose: () => void;
}

export function EditorPanel(props: EditorPanelProps & { label: string; children: JSX.Element }) {
  const controller = createPopoverController();
  createEffect(
    () => props.open,
    (open) => {
      if (open) void controller.open();
      else controller.close();
    },
  );
  return (
    <Popover.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Popover.Content
        anchor={props.anchor}
        align="start"
        aria-label={props.label}
        initialFocus="input:not([type=file])"
        finalFocus={props.finalFocus}
      >
        {props.children}
      </Popover.Content>
    </Popover.Root>
  );
}
