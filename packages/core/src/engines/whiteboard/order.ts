import type { WhiteboardObject } from "./contract.ts";
import { ordersBetween } from "../../orders.ts";

export type WhiteboardLayer = "front" | "back" | "forward" | "backward";

export const ordersOnTop = (siblings: readonly WhiteboardObject[], count: number) =>
  ordersBetween(siblings, siblings.length, count, "up");

export const ordersInLayer = (
  siblings: readonly WhiteboardObject[],
  ids: ReadonlySet<string>,
  layer: WhiteboardLayer,
): ReadonlyMap<string, string> => {
  const moving = siblings.filter(({ id }) => ids.has(id));
  const staying = siblings.filter(({ id }) => !ids.has(id));
  const first = siblings.findIndex(({ id }) => ids.has(id));
  const last = siblings.findLastIndex(({ id }) => ids.has(id));
  const passed = {
    front: staying.length,
    back: 0,
    forward: siblings.slice(0, last + 1).filter(({ id }) => !ids.has(id)).length + 1,
    backward: first - 1,
  }[layer];
  const at = Math.min(Math.max(passed, 0), staying.length);
  const target = staying.toSpliced(at, 0, ...moving);
  if (target.every((object, index) => object === siblings[index])) return new Map();
  const way = layer === "front" || layer === "forward" ? "up" : "down";
  const orders = ordersBetween(staying, at, moving.length, way);
  return new Map(moving.map(({ id }, index) => [id, orders[index]!]));
};
