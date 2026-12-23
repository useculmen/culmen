import { For } from "solid-js";
import { attributeChange, type ChangeDetails } from "@culmen/core";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface ColumnMenuProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  label: string;
  columns: readonly { key: string; header: string }[];
  shown: readonly string[];
  onShow: (key: string, shown: boolean, details: ChangeDetails) => void;
}

export function ColumnMenu(props: ColumnMenuProps) {
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      align="end"
      aria-label={props.label}
      onCheckedChange={(shown, details) =>
        props.onShow(String(details.value), shown, attributeChange(details))
      }
    >
      <For each={props.columns} keyed={(column) => column.key}>
        {(column) => (
          <Menu.CheckboxItem
            value={column().key}
            checked={props.shown.includes(column().key)}
            disabled={props.shown.length === 1 && props.shown.includes(column().key)}
            closeOnSelect={false}
          >
            {column().header}
          </Menu.CheckboxItem>
        )}
      </For>
    </AnchoredMenu>
  );
}
