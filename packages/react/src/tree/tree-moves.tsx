"use client";

import { treeMessages } from "@culmen/core";
import {
  createTreeMoves,
  takesTreeItem,
  type TreeBranches,
  type TreeChangeDetails,
  type TreeMenuPlace,
  type TreeMoveAnnouncement,
} from "@culmen/core/engines/tree-move";
import { useLayoutEffect, useState, type RefObject } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useStableActions } from "../stable-actions.ts";
import type { TreeItemData } from "./types.ts";

export interface TreeMovesProps {
  root: RefObject<HTMLElement | null>;
  heldKeys: () => Event[];
  branches: TreeBranches;
  items: TreeItemData[];
  loads: boolean;
  accepts: ((item: TreeItemData, parent: TreeItemData | null) => boolean) | undefined;
  onItemsChange: (items: TreeItemData[], details: TreeChangeDetails) => void;
}

const loadMenu = () => import("./tree-menu.tsx");

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

export function TreeMoves({
  root,
  heldKeys,
  branches,
  items,
  loads,
  accepts = takesTreeItem,
  onItemsChange,
}: TreeMovesProps) {
  const { t } = useMessages(treeMessages);
  const [loaded, setLoaded] = useState<LoadedMenu>();
  const [place, setPlace] = useState<TreeMenuPlace & { row: HTMLElement }>();
  const [isOpen, setOpen] = useState(false);
  const latest = useStableActions({
    loads: () => loads,
    accepts,
    onItemsChange,
    isExpanded: (value: string) => branches.isExpanded(value),
    expand: (...given: Parameters<TreeBranches["expand"]>) => branches.expand(...given),
    reveal: (value: string) => branches.reveal(value),
    openMenu: (next: TreeMenuPlace, row: HTMLElement) => {
      setPlace({ ...next, row });
      setOpen(true);
      loadMenu().then(setLoaded, (error: unknown) => {
        setOpen(false);
        throw error;
      });
    },
    message: (said: TreeMoveAnnouncement) => {
      if (said.type !== "moved") return t(`tree.${said.type}`, { item: said.item });
      const { item, branch, position, total } = said;
      return branch === undefined
        ? t("tree.moved", { item, position, total })
        : t("tree.movedInto", { item, position, total, branch });
    },
  });
  const [moves] = useState(() => createTreeMoves<TreeItemData>({ ...latest, branches: latest }));
  useLayoutEffect(() => moves.draw(items), [moves, items]);
  useLayoutEffect(() => moves.watch(root.current!, heldKeys()), [moves, root, heldKeys]);
  if (!loaded || !place) return null;
  return (
    <loaded.TreeMenu
      place={place}
      open={isOpen}
      onStep={(step, event) => moves.step(place.item, step, { reason: "item-press", event })}
      onClose={() => setOpen(false)}
      finalFocus={() => moves.elementOf(place.item)}
    />
  );
}
