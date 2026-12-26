import type { ExportFormat, ExportRequest } from "@culmen/core/engines/export";
import { For, Show } from "solid-js";
import { AnchoredMenu, type AnchoredMenuProps } from "./menu/anchored-menu.tsx";
import { Menu } from "./menu/menu.tsx";

export interface ExportMenuProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  label: string;
  allRows: string;
  selectedRows: string | null;
  formats: readonly { format: ExportFormat; label: string }[];
  onChoose: (format: ExportFormat, rows: ExportRequest["rows"], event: Event) => void;
}

export function ExportMenu(props: ExportMenuProps) {
  const group = (rows: ExportRequest["rows"], label: () => string) => (
    <Menu.Group>
      <Menu.GroupLabel>{label()}</Menu.GroupLabel>
      <For each={props.formats} keyed={({ format }) => format}>
        {(entry) => (
          <Menu.Item onSelect={(event) => props.onChoose(entry().format, rows, event)}>
            {entry().label}
          </Menu.Item>
        )}
      </For>
    </Menu.Group>
  );
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      align="end"
      aria-label={props.label}
    >
      {group("all", () => props.allRows)}
      <Show when={props.selectedRows !== null}>
        {group("selected", () => props.selectedRows ?? "")}
      </Show>
    </AnchoredMenu>
  );
}
