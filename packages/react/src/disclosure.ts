import { createChange, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useLayoutEffect, useRef, useState, type MouseEvent, type ToggleEvent } from "react";
import { flushSync } from "react-dom";

export interface DisclosureProps {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  onToggle?: ((event: ToggleEvent<HTMLDetailsElement>) => void) | undefined;
}

export function useDisclosure(
  { open: given, defaultOpen, onOpenChange, onToggle }: DisclosureProps,
  initial = false,
) {
  const [shown, setShown] = useState(defaultOpen ?? initial);
  const open = given ?? shown;
  const drawn = useRef(open);
  const pressed = useRef<ChangeDetails>(undefined);
  useLayoutEffect(() => {
    drawn.current = open;
  }, [open]);
  return {
    details: {
      open,
      onToggle: (event: ToggleEvent<HTMLDetailsElement>) => {
        const element = event.currentTarget;
        const details = pressed.current ?? createChange("imperative", { event: event.nativeEvent });
        pressed.current = undefined;
        onToggle?.(event);
        const requested = element.open;
        if (requested === drawn.current) return;
        flushSync(() => {
          onOpenChange?.(requested, details);
          if (!details.canceled && given === undefined) setShown(requested);
        });
        if (element.open !== drawn.current) element.open = drawn.current;
      },
    },
    summary: {
      onClick: (event: MouseEvent<HTMLElement>) => {
        pressed.current = changeFrom("trigger-press", event.nativeEvent);
      },
    },
  };
}
