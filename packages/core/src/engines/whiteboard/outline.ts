import type { TreeItemData } from "@ui-sdk/core/tree";
import { objectsById } from "./change.ts";
import type { WhiteboardContent, WhiteboardCustomKind, WhiteboardItem } from "./contract.ts";
import { itemLabel, type Translate } from "./menu.ts";
import { whiteboardChildren } from "./read.ts";

export interface WhiteboardOutlineOptions {
  t: Translate;
  kinds?: readonly WhiteboardCustomKind[];
  open?: readonly string[];
  keep?: readonly string[];
  most?: number;
}

export const whiteboardOutline = (
  board: WhiteboardContent<WhiteboardItem>,
  { t, kinds = [], open = [], keep = [], most = 200 }: WhiteboardOutlineOptions,
): TreeItemData[] => {
  const objects = objectsById(board);
  const children = whiteboardChildren(board);
  const opened = new Set(open);
  const kept = new Set(keep);
  const branch = (parent: string | undefined): TreeItemData[] => {
    const frontFirst = (children.get(parent) ?? []).toReversed();
    const listed = frontFirst.filter(({ id }, index) => index < most || kept.has(id));
    const rows = listed.map((item): TreeItemData => {
      const { id } = item;
      const label = itemLabel(item, t, kinds, (other) => objects.get(other));
      if (item.kind !== "frame" && !children.has(id)) return { value: id, label };
      return { value: id, label, children: opened.has(id) ? branch(id) : [] };
    });
    const count = frontFirst.length - listed.length;
    if (count === 0) return rows;
    const more = { value: `more ${parent ?? ""}`, label: t("whiteboard.more", { count }) };
    return [...rows, { ...more, disabled: true }];
  };
  return branch(undefined);
};
