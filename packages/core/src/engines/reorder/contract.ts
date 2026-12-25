import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";

export type MoveReason = "drag" | "move-key" | "item-press" | "imperative";

export interface MoveOrigin {
  reason: Exclude<MoveReason, "imperative">;
  event: Event;
}

export interface ListMoveRequest {
  item: string;
  index?: number;
  before?: string;
  after?: string;
}

export interface ListMove {
  item: string;
  from: number;
  to: number;
  before?: string;
  after?: string;
}

export interface ListChangeDetails extends ChangeDetails<MoveReason> {
  move: ListMove;
}

export interface TreePlace {
  parent: string | null;
  index: number;
}

export interface TreeMoveRequest {
  item: string;
  parent: string | null;
  index?: number;
  before?: string;
  after?: string;
}

export interface TreeMove {
  item: string;
  from: TreePlace;
  to: TreePlace;
  before?: string;
  after?: string;
}

export interface TreeChangeDetails extends ChangeDetails<MoveReason> {
  move: TreeMove;
}

export type TreeStep = "up" | "down" | "in" | "out";

export type DropZone = "before" | "after" | "inside";

export type Nested<T> = { value: string; children?: T[] };

export const reorderListData = {
  items: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the item that no other has" },
      label: { type: "string", required: true, holds: "What the item is called" },
    },
    holds: "The items, in order",
  },
} as const satisfies Record<string, DataSpec>;

export const reorderListActions = {
  move: {
    summary: "Move an item to another place in the list",
    inputs: {
      item: { type: "string", required: true, holds: "The id of the item" },
      index: {
        type: "number",
        holds: "Its place in the list, from 0 at the top. The end when left out",
      },
      before: {
        type: "string",
        holds: "The id of the item it goes above, instead of a place",
      },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
