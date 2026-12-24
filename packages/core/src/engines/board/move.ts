import type { BoardCard, BoardColumn, BoardMove } from "./contract.ts";

type Placed = Pick<BoardCard, "id" | "column">;

export const cardsByColumn = <T extends Placed>(
  columns: readonly Pick<BoardColumn, "id">[],
  cards: readonly T[],
): Map<string, T[]> => {
  const lists = new Map<string, T[]>(columns.map(({ id }) => [id, []]));
  for (const card of cards) lists.get(card.column)?.push(card);
  return lists;
};

export const placeCards = <T extends Placed>(
  cards: readonly T[],
  lists: Readonly<Record<string, readonly string[]>>,
): T[] => {
  const byId = new Map(cards.map((card) => [card.id, card]));
  const placed = Object.entries(lists).flatMap(([column, ids]) =>
    ids.flatMap((id) => {
      const card = byId.get(id);
      if (!card) return [];
      byId.delete(id);
      return [card.column === column ? card : { ...card, column }];
    }),
  );
  return [...placed, ...byId.values()];
};

export interface MoveRequest {
  card: string;
  column: string;
  index?: number;
  before?: string;
  after?: string;
}

export const moveCard = <T extends Placed>(
  columns: readonly Pick<BoardColumn, "id">[],
  cards: readonly T[],
  { card: id, column: to, index = Infinity, before: next, after: previous }: MoveRequest,
): { cards: T[]; move: BoardMove } | undefined => {
  const card = cards.find((entry) => entry.id === id);
  if (!card || !columns.some((column) => column.id === to)) return undefined;
  const others = cards.filter((entry) => entry !== card);
  const target = others.filter((entry) => entry.column === to);
  const neighbor = next ?? previous;
  const found = target.findIndex((entry) => entry.id === neighbor);
  if (neighbor !== undefined && found < 0) return undefined;
  const wanted = neighbor === undefined ? index : next === undefined ? found + 1 : found;
  const at = Math.min(Math.max(Math.trunc(wanted) || 0, 0), target.length);
  const current = cards.filter((entry) => entry.column === card.column).indexOf(card);
  if (card.column === to && at === current) return undefined;
  const before = target[at];
  const last = target.at(-1);
  const place = before
    ? others.indexOf(before)
    : last
      ? others.indexOf(last) + 1
      : cards.indexOf(card);
  return {
    cards: others.toSpliced(place, 0, card.column === to ? card : { ...card, column: to }),
    move: {
      card: id,
      from: card.column,
      to,
      index: at,
      ...(before && { before: before.id }),
      ...(at > 0 && { after: target[at - 1]!.id }),
    },
  };
};

export interface BoardDrop {
  card: string;
  column: string;
  index: number;
}

export const dropCard = <T extends Placed>(
  columns: readonly Pick<BoardColumn, "id">[],
  cards: readonly T[],
  next: Readonly<Record<string, readonly string[]>>,
  { card, column, index }: BoardDrop,
) => {
  const lists = cardsByColumn(columns, cards);
  const from = cards.find(({ id }) => id === card)?.column;
  const earlier = Object.fromEntries(
    Object.entries(next).map(([list, ids]) => {
      const others = ids.filter((id) => id !== card);
      const at = list === from ? lists.get(list)!.findIndex(({ id }) => id === card) : -1;
      return [list, at < 0 ? others : others.toSpliced(at, 0, card)];
    }),
  );
  const isLate = [...lists].some(
    ([list, held]) => held.map(({ id }) => id).join() !== earlier[list]?.join(),
  );
  return moveCard(columns, isLate ? placeCards(cards, earlier) : cards, { card, column, index });
};
