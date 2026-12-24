"use client";

import { documentEditorMessages } from "@culmen/core";
import type { DocumentBlock } from "@culmen/core/engines/document";
import {
  documentBlockName,
  documentBlocks,
  documentTableCommands,
  type DocumentSession,
} from "@culmen/core/engines/document-session";
import { createMenuController } from "@ui-sdk/react/menu";
import { useEffect, useState, type ReactNode } from "react";
import type { MenuFocus } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Menu } from "../menu/index.ts";

interface ToolbarMenuProps {
  session: DocumentSession;
  anchor: HTMLElement;
  focus: MenuFocus | null;
  label: string;
  onClose: () => void;
}

function ToolbarMenu({
  session,
  anchor,
  focus,
  label,
  onClose,
  children,
}: ToolbarMenuProps & { children: ReactNode }) {
  const [controller] = useState(() => createMenuController());
  useEffect(() => {
    if (!focus) {
      controller.close();
      return undefined;
    }
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) void controller.open({ focus });
    });
    return () => {
      isMounted = false;
    };
  }, [controller, focus]);
  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && onClose()}>
      <Menu.Content
        anchor={anchor}
        align="start"
        aria-label={label}
        onKeyDown={ignoreHeldEnter}
        finalFocus={() => session.menuFocus() ?? anchor}
      >
        {children}
      </Menu.Content>
    </Menu.Root>
  );
}

export function BlockMenu({ block, ...rest }: ToolbarMenuProps & { block: DocumentBlock }) {
  const { t } = useMessages(documentEditorMessages);
  const { session } = rest;
  return (
    <ToolbarMenu {...rest}>
      <Menu.RadioGroup<DocumentBlock>
        value={block}
        onValueChange={(next, { event }) =>
          session.runFromMenu({ type: "block", block: next }, event)
        }
      >
        {documentBlocks.map((each) => (
          <Menu.RadioItem key={each} value={each} closeOnSelect>
            {documentBlockName(each, t)}
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    </ToolbarMenu>
  );
}

export function TableMenu(props: ToolbarMenuProps) {
  const { t } = useMessages(documentEditorMessages);
  const { session } = props;
  return (
    <ToolbarMenu {...props}>
      {documentTableCommands.map((type) => (
        <Menu.Item key={type} onSelect={(event) => session.runFromMenu({ type }, event)}>
          {t(`documentEditor.${type}`)}
        </Menu.Item>
      ))}
    </ToolbarMenu>
  );
}
