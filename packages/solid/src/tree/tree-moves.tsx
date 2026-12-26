import { treeMessages } from "@culmen/core";
import {
  createTreeMoves,
  takesTreeItem,
  type TreeBranches,
  type TreeChangeDetails,
  type TreeMenuPlace,
} from "@culmen/core/engines/tree-move";
import { Dynamic } from "@solidjs/web";
import type { TreeItemData } from "@ui-sdk/solid/tree";
import { createEffect, createSignal, onSettled, Show, type Component } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import type { TreeMenuProps } from "./tree-menu.tsx";

export interface TreeMovesProps {
  root: HTMLElement;
  heldKeys: () => Event[];
  branches: TreeBranches;
  items: readonly TreeItemData[];
  loads: boolean;
  accepts: ((item: TreeItemData, parent: TreeItemData | null) => boolean) | undefined;
  onItemsChange: (items: TreeItemData[], details: TreeChangeDetails) => void;
}

export function TreeMoves(props: TreeMovesProps) {
  const { t } = useMessages(treeMessages);
  const [Menu, setMenu] = createSignal<Component<TreeMenuProps>>();
  const [place, setPlace] = createSignal<TreeMenuPlace & { row: HTMLElement }>();
  const [isOpen, setOpen] = createSignal(false);

  const moves = createTreeMoves<TreeItemData>({
    branches: {
      isExpanded: (value) => props.branches.isExpanded(value),
      expand: (value, why) => props.branches.expand(value, why),
      reveal: (value) => props.branches.reveal(value),
    },
    loads: () => props.loads,
    accepts: (item, parent) => (props.accepts ?? takesTreeItem)(item, parent),
    onItemsChange: (items, details) => props.onItemsChange(items, details),
    openMenu: (next, row) => {
      setPlace({ ...next, row });
      setOpen(true);
      if (Menu()) return;
      import("./tree-menu.tsx").then(
        ({ TreeMenu }) => setMenu(() => TreeMenu),
        (error: unknown) => {
          setOpen(false);
          throw error;
        },
      );
    },
    message: (said) => {
      if (said.type !== "moved") return t(`tree.${said.type}`, { item: said.item });
      const { item, branch, position, total } = said;
      return branch === undefined
        ? t("tree.moved", { item, position, total })
        : t("tree.movedInto", { item, position, total, branch });
    },
  });

  createEffect(
    () => props.items,
    (items) => moves.draw(items),
  );
  onSettled(() => moves.watch(props.root, props.heldKeys()));

  return (
    <Show when={place() && Menu()}>
      <Dynamic
        component={Menu()!}
        place={place()!}
        open={isOpen()}
        onStep={(step, event) => moves.step(place()!.item, step, { reason: "item-press", event })}
        onClose={() => setOpen(false)}
        finalFocus={() => moves.elementOf(place()!.item)}
      />
    </Show>
  );
}
