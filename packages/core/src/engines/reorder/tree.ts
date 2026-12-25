import type { DropZone, Nested, TreeMove, TreeMoveRequest, TreeStep } from "./contract.ts";
import { neighborsAt, placeAmong } from "./place.ts";

interface Found<T> {
  item: T;
  index: number;
  siblings: readonly T[];
  parents: readonly T[];
}

const find = <T extends Nested<T>>(
  items: readonly T[],
  value: string,
  parents: readonly T[] = [],
): Found<T> | undefined => {
  for (const [index, item] of items.entries()) {
    if (item.value === value) return { item, index, siblings: items, parents };
    const found = item.children && find(item.children, value, [...parents, item]);
    if (found) return found;
  }
  return undefined;
};

const parentOf = ({ parents }: Found<{ value: string }>) => parents.at(-1)?.value ?? null;

const isWithin = ({ item, parents }: Found<{ value: string }>, value: string) =>
  item.value === value || parents.some((parent) => parent.value === value);

const editChildren = <T extends Nested<T>>(
  items: readonly T[],
  [next, ...rest]: readonly T[],
  edit: (children: readonly T[]) => T[],
): T[] => {
  if (!next) return edit(items);
  return items.map((item) =>
    item.value === next.value
      ? { ...item, children: editChildren(item.children ?? [], rest, edit) }
      : item,
  );
};

export const moveTreeItem = <T extends Nested<T>>(
  items: readonly T[],
  request: TreeMoveRequest,
): { items: T[]; move: TreeMove } | undefined => {
  const { item: value, parent } = request;
  const found = find(items, value);
  const target = parent === null ? undefined : find(items, parent);
  if (!found || (parent !== null && (!target || isWithin(target, value)))) return undefined;
  const others = (target ? (target.item.children ?? []) : items).filter(
    (item) => item.value !== value,
  );
  const ids = others.map((item) => item.value);
  const index = placeAmong(ids, request);
  const from = { parent: parentOf(found), index: found.index };
  if (index === undefined || (from.parent === parent && from.index === index)) return undefined;
  const without = editChildren(items, found.parents, (children) =>
    children.toSpliced(found.index, 1),
  );
  return {
    items: editChildren(without, target ? [...target.parents, target.item] : [], (children) =>
      children.toSpliced(index, 0, found.item),
    ),
    move: { item: value, from, to: { parent, index }, ...neighborsAt(ids, index) },
  };
};

export const stepTreeItem = <T extends Nested<T>>(
  items: readonly T[],
  item: string,
  step: TreeStep,
): TreeMoveRequest | undefined => {
  const found = find(items, item);
  if (!found) return undefined;
  const { index, siblings, parents } = found;
  const parent = parentOf(found);
  if (step === "out")
    return parent === null
      ? undefined
      : { item, parent: parents.at(-2)?.value ?? null, after: parent };
  const above = siblings[index - 1];
  if (step === "in") return above && { item, parent: above.value };
  if (step === "up") return above && { item, parent, index: index - 1 };
  return index + 1 < siblings.length ? { item, parent, index: index + 1 } : undefined;
};

export const dropTreeItem = <T extends Nested<T>>(
  items: readonly T[],
  item: string,
  target: string,
  zone: DropZone,
  isOpen: boolean,
): TreeMoveRequest | undefined => {
  const over = find(items, target);
  if (!over || isWithin(over, item)) return undefined;
  const parent = parentOf(over);
  const isFirstChild = zone === "after" && isOpen && (over.item.children?.length ?? 0) > 0;
  const request: TreeMoveRequest =
    zone === "inside"
      ? { item, parent: target }
      : isFirstChild
        ? { item, parent: target, index: 0 }
        : { item, parent, [zone]: target };
  return moveTreeItem(items, request) && request;
};

export const dropZone = (offset: number, size: number, takesInside: boolean): DropZone => {
  const edge = takesInside ? size / 4 : size / 2;
  if (offset < edge) return "before";
  return offset >= size - edge ? "after" : "inside";
};
