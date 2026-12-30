import { ordersBetween } from "../../orders.ts";
import type { RecordPatch } from "../together/index.ts";
import type { BoardCard, BoardMove } from "./contract.ts";

export interface BoardPlace {
  card: string;
}

export interface OrderedCard extends BoardCard {
  order: string;
}

const byOrder = (one: OrderedCard, other: OrderedCard) => {
  const [a, b] = one.order === other.order ? [one.id, other.id] : [one.order, other.order];
  return a < b ? -1 : 1;
};

export const orderCards = <T extends BoardCard>(cards: readonly T[]): (T & OrderedCard)[] => {
  const orders = ordersBetween([], 0, cards.length, "up");
  return cards.map((card, index) => ({ ...card, order: orders[index]! }));
};

export const movePatches = <T extends OrderedCard>(
  cards: readonly T[],
  { card: id, to, before, after }: BoardMove,
): RecordPatch<T>[] => {
  const card = cards.find((entry) => entry.id === id);
  if (!card) return [];
  const others = cards.filter((entry) => entry.column === to && entry !== card).toSorted(byOrder);
  const next = others.findIndex((entry) => entry.id === before);
  const previous = others.findIndex((entry) => entry.id === after);
  const at = next >= 0 ? next : previous >= 0 ? previous + 1 : others.length;
  const beside = others[at - 1];
  const tied = others.slice(at).filter((entry) => entry.order === beside?.order);
  const [order, ...orders] = ordersBetween(others, at, 1 + tied.length, "up");
  const old = { column: card.column, order: card.order } as Partial<T>;
  return [
    { type: "changed", id, before: old, after: { column: to, order } as Partial<T> },
    ...tied.map((entry, index): RecordPatch<T> => ({
      type: "changed",
      id: entry.id,
      before: { order: entry.order } as Partial<T>,
      after: { order: orders[index] } as Partial<T>,
    })),
  ];
};

export const addedOrder = (cards: readonly OrderedCard[], column: string): string =>
  ordersBetween(
    cards.filter((card) => card.column === column).toSorted(byOrder),
    cards.filter((card) => card.column === column).length,
    1,
    "up",
  )[0]!;
