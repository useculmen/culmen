import { createSignal, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface DisclosureProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onToggle?: JSX.DetailsHtmlAttributes<HTMLDetailsElement>["onToggle"];
}

export const disclosureKeys = ["open", "defaultOpen", "onOpenChange", "onToggle"] as const;

export function createDisclosure(props: DisclosureProps, initial = false) {
  const [shown, setShown] = createSignal(untrack(() => props.defaultOpen ?? initial));
  const open = () => props.open ?? shown();
  const onToggle = (
    event: ToggleEvent & { currentTarget: HTMLDetailsElement; target: Element },
  ) => {
    const handler = props.onToggle;
    if (typeof handler === "function") handler(event);
    else if (handler) handler[0](handler[1], event);
    const requested = event.currentTarget.open;
    if (requested === open()) return;
    if (props.open === undefined) setShown(requested);
    props.onOpenChange?.(requested);
    if (props.open !== undefined) event.currentTarget.open = props.open;
  };
  return { open, onToggle };
}
