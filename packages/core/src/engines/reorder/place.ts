interface PlaceRequest {
  index?: number;
  before?: string;
  after?: string;
}

export const placeAmong = (
  others: readonly string[],
  { index = Infinity, before, after }: PlaceRequest,
): number | undefined => {
  const neighbor = before ?? after;
  if (neighbor === undefined) return Math.min(Math.max(Math.trunc(index) || 0, 0), others.length);
  const at = others.indexOf(neighbor);
  if (at < 0) return undefined;
  return before === undefined ? at + 1 : at;
};

export const neighborsAt = (others: readonly string[], at: number) => {
  const [after, before] = [others[at - 1], others[at]];
  return {
    ...(before !== undefined && { before }),
    ...(after !== undefined && { after }),
  };
};
