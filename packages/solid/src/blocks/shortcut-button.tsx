import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { omit } from "solid-js";
import { Tooltip, type TooltipTriggerProps } from "../tooltip/tooltip.tsx";

export function ShortcutButton(props: TooltipTriggerProps & { keys: string }) {
  const hint = useShortcutHint(() => props.keys);
  const rest = omit(props, "keys");
  return (
    <Tooltip.Root>
      <Tooltip.Trigger {...rest} aria-keyshortcuts={hint.ariaKeyshortcuts()} />
      <Tooltip.Content>{hint.text()}</Tooltip.Content>
    </Tooltip.Root>
  );
}
