"use client";

import { treeMessages } from "@culmen/core";
import type { TreeMenuPlace, TreeStep } from "@culmen/core/engines/tree-move";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Item } from "../menu/menu.tsx";

export interface TreeMenuProps {
  place: TreeMenuPlace & { row: HTMLElement };
  open: boolean;
  onStep: (step: TreeStep, event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function TreeMenu({ place, open, onStep, onClose, finalFocus }: TreeMenuProps) {
  const { t } = useMessages(treeMessages);
  const { label, row, up, down, into, outOf } = place;
  return (
    <AnchoredMenu
      anchor={row}
      focus={open ? "first" : null}
      aria-label={t("tree.menu", { item: label })}
      onClose={onClose}
      finalFocus={finalFocus}
    >
      {up && <Item onSelect={(event) => onStep("up", event)}>{t("tree.moveUp")}</Item>}
      {down && <Item onSelect={(event) => onStep("down", event)}>{t("tree.moveDown")}</Item>}
      {into !== undefined && (
        <Item onSelect={(event) => onStep("in", event)}>
          {t("tree.moveInto", { branch: into })}
        </Item>
      )}
      {outOf !== undefined && (
        <Item onSelect={(event) => onStep("out", event)}>
          {t("tree.moveOutOf", { branch: outOf })}
        </Item>
      )}
    </AnchoredMenu>
  );
}
