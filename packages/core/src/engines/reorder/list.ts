import type { ListMove, ListMoveRequest } from "./contract.ts";
import { neighborsAt, placeAmong } from "./place.ts";

export const moveItem = <T extends { id: string }>(
  items: readonly T[],
  request: ListMoveRequest,
): { items: T[]; move: ListMove } | undefined => {
  const from = items.findIndex(({ id }) => id === request.item);
  if (from < 0) return undefined;
  const others = items.toSpliced(from, 1);
  const ids = others.map(({ id }) => id);
  const to = placeAmong(ids, request);
  if (to === undefined || to === from) return undefined;
  return {
    items: others.toSpliced(to, 0, items[from]!),
    move: { item: request.item, from, to, ...neighborsAt(ids, to) },
  };
};
