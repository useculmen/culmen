"use client";

import type { PromptTool } from "@culmen/core/engines/prompt";
import { attachIcon } from "@culmen/icons";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { CheckboxItem, Item, Separator } from "../menu/menu.tsx";

export interface AddListProps extends Pick<AnchoredMenuProps, "anchor" | "focus" | "onClose"> {
  label: string;
  tools: readonly PromptTool[];
  active: readonly string[];
  attachLabel: string;
  onAttach: (() => void) | undefined;
  onToggle: (id: string, on: boolean, event: Event | undefined) => void;
}

export function AddList({
  label,
  tools,
  active,
  attachLabel,
  onAttach,
  onToggle,
  ...place
}: AddListProps) {
  return (
    <AnchoredMenu {...place} side="top" align="start" aria-label={label}>
      {onAttach && (
        <>
          <Item icon={attachIcon} onSelect={() => onAttach()}>
            {attachLabel}
          </Item>
          <Separator />
        </>
      )}
      {tools.map((tool) => (
        <CheckboxItem
          key={tool.id}
          className="culmen-prompt-editor__tool-option"
          value={tool.id}
          checked={active.includes(tool.id)}
          disabled={tool.disabled ?? false}
          closeOnSelect
          onCheckedChange={(on, details) => onToggle(tool.id, on, details.event)}
        >
          <span className="culmen-prompt-editor__tool-text">
            <span>{tool.label}</span>
            {tool.description && (
              <span className="culmen-prompt-editor__option-description">{tool.description}</span>
            )}
          </span>
        </CheckboxItem>
      ))}
    </AnchoredMenu>
  );
}
