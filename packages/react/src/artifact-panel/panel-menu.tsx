"use client";

import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Item, RadioGroup, RadioItem } from "../menu/menu.tsx";
import type { PanelMenuItem, PanelMenuProps } from "./types.ts";

function Label({ item }: { item: PanelMenuItem }) {
  return (
    <span className="culmen-artifact-panel__option">
      <span>{item.label}</span>
      {item.description && (
        <span className="culmen-artifact-panel__option-description">{item.description}</span>
      )}
    </span>
  );
}

export function PanelMenu({ anchor, focus, onClose, label, items, value, onPick }: PanelMenuProps) {
  return (
    <AnchoredMenu
      className="culmen-artifact-panel__menu"
      anchor={anchor}
      focus={focus}
      onClose={onClose}
      container={anchor.closest<HTMLElement>(".culmen-artifact-panel")}
      aria-label={label}
    >
      {value === undefined ? (
        items.map((item) => (
          <Item
            key={item.value}
            value={item.value}
            label={item.label}
            disabled={item.disabled ?? false}
            onSelect={(event) => onPick(item.value, { event })}
          >
            <Label item={item} />
          </Item>
        ))
      ) : (
        <RadioGroup
          aria-label={label}
          value={value ?? ""}
          onValueChange={(next, { source, event }) => onPick(next, { source, event })}
        >
          {items.map((item) => (
            <RadioItem key={item.value} value={item.value} label={item.label} closeOnSelect>
              <Label item={item} />
            </RadioItem>
          ))}
        </RadioGroup>
      )}
    </AnchoredMenu>
  );
}
