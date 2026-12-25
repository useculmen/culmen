import { announce, bindHold, isRTL, sourceOf } from "@ui-sdk/core";
import { createChange } from "../../change.ts";
import { createPendingEdits } from "../../pending-edits.ts";
import { sameValue } from "../../same-value.ts";
import { hasOwnMenu, isTreeMoveKey } from "../../tree-keys.ts";
import type {
  MoveOrigin,
  Nested,
  TreeChangeDetails,
  TreeMoveRequest,
  TreeStep,
} from "../reorder/contract.ts";
import { find, parentOf } from "../reorder/find.ts";
import { dropTreeItem, moveTreeItem, stepTreeItem } from "../reorder/tree.ts";
import { itemAround, rowOf, watchTreeDrag } from "./drag.ts";

export type { TreeChangeDetails, TreeMove, TreeStep } from "../reorder/contract.ts";

export type MovableTreeItem<T> = Nested<T> & { label: string; disabled?: boolean };

export type TreeMoveAnnouncement =
  | { type: "moved"; item: string; branch: string | undefined; position: number; total: number }
  | { type: "unchanged" | "refused"; item: string };

export interface TreeMenuPlace {
  item: string;
  label: string;
  up: boolean;
  down: boolean;
  into: string | undefined;
  outOf: string | undefined;
}

export interface TreeBranches {
  isExpanded: (value: string) => boolean;
  expand: (
    value: string,
    options: { reason: "list-navigation" | "item-press"; event: Event },
  ) => unknown;
  reveal: (value: string) => void;
}

export interface TreeMovesOptions<T extends MovableTreeItem<T>> {
  branches: TreeBranches;
  loads: () => boolean;
  accepts: (item: T, parent: T | null) => boolean;
  onItemsChange: (items: T[], details: TreeChangeDetails) => void;
  openMenu: (place: TreeMenuPlace, row: HTMLElement) => void;
  message: (announcement: TreeMoveAnnouncement) => string;
}

const longestWait = 10_000;

const steps: Record<string, TreeStep> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowRight: "in",
  ArrowLeft: "out",
};

export const takesTreeItem = <T extends MovableTreeItem<T>>(_: T, parent: T | null) =>
  parent === null || (parent.children !== undefined && !parent.disabled);

const placeIn = <T extends MovableTreeItem<T>>(items: readonly T[], item: string) => {
  const found = find(items, item);
  if (!found) return null;
  const { siblings, index } = found;
  return [parentOf(found), siblings[index - 1]?.value, siblings[index + 1]?.value];
};


const isFocusLost = () =>
  document.activeElement === null || document.activeElement === document.body;

export const createTreeMoves = <T extends MovableTreeItem<T>>(options: TreeMovesOptions<T>) => {
  const { branches } = options;
  let stored: readonly T[] = [];
  const pending = createPendingEdits(() => stored);
  const itemsNow = pending.value;
  let root: HTMLElement | undefined;
  let followed: { item: string; place: unknown; until: number } | undefined;

  const elementOf = (item: string) =>
    root?.querySelector<HTMLElement>(`[data-item="${CSS.escape(item)}"]`) ?? null;

  const takeFocus = (item: string) => elementOf(item)?.focus({ preventScroll: true });

  const isUnopened = ({ value, children }: T) =>
    children?.length === 0 && options.loads() && !branches.isExpanded(value);

  const isFixed = (item: T | undefined) =>
    item === undefined || item.disabled === true || root?.matches("[data-disabled]") === true;

  const allows = (items: readonly T[], { item, parent }: TreeMoveRequest) => {
    const moved = find(items, item)?.item;
    const target = parent === null ? null : find(items, parent)?.item;
    return (
      moved !== undefined &&
      !isFixed(moved) &&
      target !== undefined &&
      options.accepts(moved, target)
    );
  };

  const stepFrom = (items: readonly T[], item: string, step: TreeStep) => {
    const request = stepTreeItem(items, item, step);
    return request && allows(items, request) ? request : undefined;
  };

  const say = (announcement: TreeMoveAnnouncement) =>
    announce(options.message(announcement), { priority: "assertive" });

  const open = (branch: string, { reason, event }: MoveOrigin) => {
    if (elementOf(branch)?.hasAttribute("data-loading")) return;
    branches.expand(branch, {
      reason: reason === "move-key" ? "list-navigation" : "item-press",
      event,
    });
  };

  const move = (request: TreeMoveRequest, origin: MoveOrigin) => {
    const { item, parent } = request;
    const items = itemsNow();
    const { label } = find(items, item)!.item;
    const result = allows(items, request) ? moveTreeItem(items, request) : undefined;
    if (!result) return say({ type: "unchanged", item: label });
    const { move: made } = result;
    const { reason, event } = origin;
    const details = Object.assign(createChange(reason, { source: sourceOf(event), event }), {
      move: made,
    }) as TreeChangeDetails;
    const place = placeIn(result.items, item);
    followed = { item, place, until: Date.now() + longestWait };
    options.onItemsChange(result.items, details);
    if (details.canceled) {
      followed = undefined;
      return say({ type: "refused", item: label });
    }
    pending.add(result.items, {
      replay: (now) =>
        moveTreeItem(now, {
          item,
          parent,
          ...(made.after === undefined ? { index: 0 } : { after: made.after }),
        })?.items,
      part: (now) => placeIn(now, item),
    });
    if (parent !== null && !branches.isExpanded(parent)) open(parent, origin);
    const { siblings, parents } = find(result.items, item)!;
    say({
      type: "moved",
      item: label,
      branch: parents.at(-1)?.label,
      position: made.to.index + 1,
      total: siblings.length,
    });
  };

  const step = (item: string, by: TreeStep, origin: MoveOrigin) => {
    const items = itemsNow();
    const found = find(items, item);
    if (!found) return;
    if (origin.reason === "item-press") takeFocus(item);
    const request = stepFrom(items, item, by);
    if (!request) {
      say({ type: found.item.disabled ? "refused" : "unchanged", item: found.item.label });
      return;
    }
    const branch = by === "in" ? find(items, request.parent!)!.item : undefined;
    if (branch && isUnopened(branch)) open(branch.value, origin);
    else move(request, origin);
  };

  const menuPlace = (item: string): TreeMenuPlace | undefined => {
    const items = itemsNow();
    const found = find(items, item);
    if (!found) return undefined;
    const labelIn = (by: "in" | "out") => {
      const request = stepFrom(items, item, by);
      if (!request) return undefined;
      return find(items, by === "in" ? request.parent! : request.after!)!.item.label;
    };
    const place = {
      item,
      label: found.item.label,
      up: stepFrom(items, item, "up") !== undefined,
      down: stepFrom(items, item, "down") !== undefined,
      into: labelIn("in"),
      outOf: labelIn("out"),
    };
    return place.up || place.down || place.into !== undefined || place.outOf !== undefined
      ? place
      : undefined;
  };

  const menuFor = (target: EventTarget | null) => {
    const element = hasOwnMenu(target) ? null : itemAround(target);
    const place = element && menuPlace(element.dataset["item"]!);
    return place ? () => options.openMenu(place, rowOf(element)) : null;
  };

  const itemAt = (value: string) => find(itemsNow(), value)?.item;

  const canPut = (request: TreeMoveRequest | undefined) =>
    request && allows(itemsNow(), request) ? request : undefined;

  const watchDrag = (element: HTMLElement) => {
    return watchTreeDrag(element, {
      canMove: (item) => !isFixed(itemAt(item)),
      canOpen: (value) => {
        const branch = itemAt(value);
        return branch?.children !== undefined && !branch.disabled && !branches.isExpanded(value);
      },
      canPutInside: (item, value) => {
        const branch = itemAt(value);
        return (
          branch !== undefined &&
          !isUnopened(branch) &&
          canPut({ item, parent: value }) !== undefined
        );
      },
      requestFor: (item, target, zone) =>
        canPut(dropTreeItem(itemsNow(), item, target, zone, branches.isExpanded(target))),
      requestForEnd: (item) => {
        const request = { item, parent: null };
        return moveTreeItem(itemsNow(), request) && canPut(request);
      },
      onOpen: (branch, event) => open(branch, { reason: "drag", event }),
      onDrop: (request, event) => {
        takeFocus(request.item);
        move(request, { reason: "drag", event });
      },
    });
  };

  const press = (event: Event) => {
    if (event.type === "contextmenu") return menuFor(event.target)?.();
    if (!isTreeMoveKey(event as KeyboardEvent)) return;
    event.preventDefault();
    const element = event.target as HTMLElement;
    const by = steps[(event as KeyboardEvent).key]!;
    const turned = by === "in" ? "out" : by === "out" ? "in" : by;
    step(element.dataset["item"]!, isRTL(element) ? turned : by, { reason: "move-key", event });
  };

  return {
    elementOf,
    step,
    draw: (items: readonly T[]) => {
      stored = items;
      itemsNow();
      if (!followed) return;
      const { item, place, until } = followed;
      const isStored = sameValue(placeIn(stored, item), place);
      const element = elementOf(item);
      if (isFocusLost()) {
        if (element?.checkVisibility()) takeFocus(item);
        else branches.reveal(item);
      }
      if (isStored) (element && rowOf(element))?.scrollIntoView({ block: "nearest" });
      if (isStored || Date.now() > until || document.activeElement !== element)
        followed = undefined;
    },
    watch: (element: HTMLElement, held: readonly Event[]) => {
      root = element;
      const listeners = new AbortController();
      const { signal } = listeners;
      const leave = (event: Event) => {
        const isTab = event instanceof KeyboardEvent && event.key === "Tab";
        if (isTab || (event.type !== "keydown" && !event.composedPath().includes(element)))
          followed = undefined;
      };
      for (const type of ["pointerdown", "focusin", "keydown"])
        element.ownerDocument.addEventListener(type, leave, { capture: true, signal });
      root.addEventListener("keydown", press, { capture: true, signal });
      root.addEventListener(
        "contextmenu",
        (event) => {
          if (event.defaultPrevented || element.matches("[data-holding]")) return;
          const openMenu = menuFor(event.target);
          if (!openMenu) return;
          event.preventDefault();
          openMenu();
        },
        { signal },
      );
      const release = bindHold(root, {
        keys: [],
        onPress: ({ event, input }) => input === "touch" && menuFor(event.target) !== null,
        onHold: ({ event }) => menuFor(event.target)?.(),
      });
      const releaseDrag = watchDrag(root);
      for (const event of held) press(event);
      return () => {
        listeners.abort();
        release();
        releaseDrag();
        root = undefined;
      };
    },
  };
};

export type TreeMoves = ReturnType<typeof createTreeMoves>;
