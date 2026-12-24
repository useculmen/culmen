import { For } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import type { DocumentBlock, DocumentCommand } from "@culmen/core/engines/document";
import {
  documentBlockName,
  documentBlocks,
  documentTableCommands,
} from "@culmen/core/engines/document-session";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface ToolbarMenuProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  finalFocus: () => HTMLElement | null;
  label: string;
  block: DocumentBlock;
  onRun: (command: DocumentCommand, event: Event | undefined) => void;
}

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
        <For each={documentBlocks}>
          {(block) => (
            <Menu.RadioItem value={block} closeOnSelect>
              {documentBlockName(block, t)}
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
      <For each={documentTableCommands}>
        {(type) => (
          <Menu.Item onSelect={(event) => props.onRun({ type }, event)}>
            {t(`documentEditor.${type}`)}
          </Menu.Item>
        )}
      </For>
    </AnchoredMenu>
  );
}
