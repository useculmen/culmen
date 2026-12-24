import { For } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import type { DocumentBlock, DocumentCommand } from "@culmen/core/engines/document";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";
import { blockName } from "./block-name.ts";

export interface ToolbarMenuProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  finalFocus: () => HTMLElement | null;
  label: string;
  block: DocumentBlock;
  onRun: (command: DocumentCommand, event: Event | undefined) => void;
}

const blocks = ["paragraph", "heading1", "heading2", "heading3", "heading4", "code"] as const;

const tableCommands = ["row", "column", "deleteRow", "deleteColumn", "deleteTable"] as const;

export function BlockMenu(props: ToolbarMenuProps) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      finalFocus={props.finalFocus}
      align="start"
      aria-label={props.label}
    >
      <Menu.RadioGroup<DocumentBlock>
        value={props.block}
        onValueChange={(block, { event }) => props.onRun({ type: "block", block }, event)}
      >
        <For each={blocks}>
          {(block) => (
            <Menu.RadioItem value={block} closeOnSelect>
              {blockName(block, t)}
            </Menu.RadioItem>
          )}
        </For>
      </Menu.RadioGroup>
    </AnchoredMenu>
  );
}

export function TableMenu(props: ToolbarMenuProps) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      finalFocus={props.finalFocus}
      align="start"
      aria-label={props.label}
    >
      <For each={tableCommands}>
        {(type) => (
          <Menu.Item onSelect={(event) => props.onRun({ type }, event)}>
            {t(`documentEditor.${type}`)}
          </Menu.Item>
        )}
      </For>
    </AnchoredMenu>
  );
}
