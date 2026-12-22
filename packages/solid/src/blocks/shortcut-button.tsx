import type { IconSource } from "@culmen/icons";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Icon } from "../icon/icon.tsx";
import { Tooltip, type TooltipTriggerProps } from "../tooltip/tooltip.tsx";

export function ShortcutButton(
  props: Omit<TooltipTriggerProps, "class" | "children"> & {
    keys: string;
    startIcon?: IconSource;
    icon?: IconSource;
    children?: JSX.Element;
  },
) {
  const hint = useShortcutHint(() => props.keys);
  const rest = omit(props, "keys", "startIcon", "icon", "children");
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        {...rest}
        class={props.icon ? "culmen-icon-button" : ""}
        aria-keyshortcuts={hint.ariaKeyshortcuts()}
      >
        <Show
          when={props.icon}
          fallback={
            <>
              <Show when={props.startIcon}>
                {(icon) => <Icon icon={icon()} class="culmen-button__icon" decorative />}
              </Show>
              <span class="culmen-button__label">{props.children}</span>
            </>
          }
        >
          {(icon) => <Icon icon={icon()} size={props.size ?? "md"} decorative />}
        </Show>
      </Tooltip.Trigger>
      <Tooltip.Content>
        {props.icon ? `${props["aria-label"]} (${hint.text()})` : hint.text()}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
