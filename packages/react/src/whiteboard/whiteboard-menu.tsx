"use client";

import { whiteboardMessages } from "@culmen/core";
import {
  editNameOf,
  whiteboardMenu,
  type WhiteboardCustomKind,
  type WhiteboardItem,
  type WhiteboardMenuAction,
} from "@culmen/core/engines/whiteboard";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Item, Separator, Sub, SubContent, SubTrigger } from "../menu/menu.tsx";

export interface WhiteboardMenuProps extends Required<
  Pick<AnchoredMenuProps, "anchor" | "focus" | "onClose" | "finalFocus">
> {
  items: readonly WhiteboardItem[];
  kinds: readonly WhiteboardCustomKind[];
  itemOf: (id: string) => WhiteboardItem | undefined;
  onAct: (action: WhiteboardMenuAction, event: Event) => void;
  onEdit: () => void;
  onRemove: (event: Event) => void;
}

export function WhiteboardMenu({
  items,
  kinds,
  itemOf,
  onAct,
  onEdit,
  onRemove,
  ...anchored
}: WhiteboardMenuProps) {
  const { t } = useMessages(whiteboardMessages);
  const editName = editNameOf(items, kinds);
  return (
    <AnchoredMenu {...anchored}>
      {editName && <Item onSelect={onEdit}>{t(editName)}</Item>}
      {whiteboardMenu(items, itemOf).map(({ label, staysOpen, items: choices }) => (
        <Sub key={label}>
          <SubTrigger>{t(label)}</SubTrigger>
          <SubContent>
            {choices.map((choice) => (
              <Item
                key={choice.label}
                closeOnSelect={!staysOpen}
                onSelect={(event) => onAct(choice.action, event)}
              >
                {t(choice.label)}
              </Item>
            ))}
          </SubContent>
        </Sub>
      ))}
      <Separator />
      <Item destructive onSelect={onRemove}>
        {t("whiteboard.remove")}
      </Item>
    </AnchoredMenu>
  );
}
