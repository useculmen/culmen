import { treeMessages } from "@culmen/core";
import type { TreeMenuPlace, TreeStep } from "@culmen/core/engines/tree-move";
import { Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface TreeMenuProps {
  place: TreeMenuPlace & { row: HTMLElement };
  open: boolean;
  onStep: (step: TreeStep, event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function TreeMenu(props: TreeMenuProps) {
  const { t } = useMessages(treeMessages);
  return (
    <AnchoredMenu
      anchor={props.place.row}
      open={props.open ? "first" : null}
      aria-label={t("tree.menu", { item: props.place.label })}
      onClose={() => props.onClose()}
      finalFocus={() => props.finalFocus()}
    >
      <Show when={props.place.up}>
        <Menu.Item onSelect={(event) => props.onStep("up", event)}>{t("tree.moveUp")}</Menu.Item>
      </Show>
      <Show when={props.place.down}>
        <Menu.Item onSelect={(event) => props.onStep("down", event)}>
          {t("tree.moveDown")}
        </Menu.Item>
      </Show>
      <Show when={props.place.into !== undefined}>
        <Menu.Item onSelect={(event) => props.onStep("in", event)}>
          {t("tree.moveInto", { branch: props.place.into ?? "" })}
        </Menu.Item>
      </Show>
      <Show when={props.place.outOf !== undefined}>
        <Menu.Item onSelect={(event) => props.onStep("out", event)}>
          {t("tree.moveOutOf", { branch: props.place.outOf ?? "" })}
        </Menu.Item>
      </Show>
    </AnchoredMenu>
  );
}
