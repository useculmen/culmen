import { createChange, type ChangeDetails } from "@culmen/core";
import { createSignal, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { callHandler, changeFrom } from "./change.ts";

export interface DisclosureProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  onToggle?: JSX.DetailsHtmlAttributes<HTMLDetailsElement>["onToggle"];
}

export const disclosureKeys = ["open", "defaultOpen", "onOpenChange", "onToggle"] as const;

export function createDisclosure(props: DisclosureProps, initial = false) {
  const [shown, setShown] = createSignal(untrack(() => props.defaultOpen ?? initial));
  const open = () => props.open ?? shown();
  let pressed: ChangeDetails | undefined;
  const onPress = (event: MouseEvent) => {
    pressed = changeFrom("trigger-press", event);
  };
  const onToggle = (
    event: ToggleEvent & { currentTarget: HTMLDetailsElement; target: Element },
  ) => {
    const details = pressed ?? createChange("imperative", { event });
    pressed = undefined;
    callHandler(props.onToggle, event);
    const requested = event.currentTarget.open;
    if (requested === open()) return;
    props.onOpenChange?.(requested, details);
    if (details.canceled || props.open !== undefined) event.currentTarget.open = open();
    else setShown(requested);
  };
  return { open, onPress, onToggle };
}
