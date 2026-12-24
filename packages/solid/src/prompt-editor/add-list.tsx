import { For, omit, Show } from "solid-js";
import { attachIcon, type IconSource } from "@culmen/icons";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface PromptTool {
  id: string;
  label: string;
  icon?: IconSource;
  description?: string;
  disabled?: boolean;
}

export interface AddListProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  label: string;
  tools: readonly PromptTool[];
  active: readonly string[];
  attachLabel: string;
  onAttach: (() => void) | undefined;
  onToggle: (id: string, on: boolean, event: Event | undefined) => void;
}

export function AddList(props: AddListProps) {
  const place = omit(props, "label", "tools", "active", "attachLabel", "onAttach", "onToggle");
  return (
    <AnchoredMenu {...place} side="top" align="start" aria-label={props.label}>
      <Show when={props.onAttach}>
        <Menu.Item icon={attachIcon} onSelect={() => props.onAttach?.()}>
          {props.attachLabel}
        </Menu.Item>
        <Menu.Separator />
      </Show>
      <For each={props.tools} keyed={(tool) => tool.id}>
        {(tool) => (
          <Menu.CheckboxItem
            class="culmen-prompt-editor__tool-option"
            value={tool().id}
            checked={props.active.includes(tool().id)}
            disabled={tool().disabled ?? false}
            closeOnSelect
            onCheckedChange={(on, details) => props.onToggle(tool().id, on, details.event)}
          >
            <span class="culmen-prompt-editor__tool-text">
              <span>{tool().label}</span>
              <Show when={tool().description}>
                <span class="culmen-prompt-editor__option-detail">{tool().description}</span>
              </Show>
            </span>
          </Menu.CheckboxItem>
        )}
      </For>
    </AnchoredMenu>
  );
}
