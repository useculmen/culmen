import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";

const readable = (order: string | undefined) => {
  if (order === undefined) return null;
  try {
    generateKeyBetween(order, null);
    return order;
  } catch {
    return null;
  }
};

export const ordersBetween = (
  siblings: readonly { order: string }[],
  at: number,
  count: number,
  way: "up" | "down",
) => {
  const below = siblings[at - 1]?.order;
  const above = siblings[at]?.order;
  const [low, high] =
    way === "up"
      ? [below, siblings.slice(at).find(({ order }) => below === undefined || order > below)?.order]
      : [
          siblings.slice(0, at).findLast(({ order }) => above === undefined || order < above)
            ?.order,
          above,
        ];
  return generateNKeysBetween(readable(low), readable(high), count);
};
