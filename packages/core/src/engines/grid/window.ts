export interface RowPlace {
  key: string;
  offset: number;
}

export interface RowWindow {
  start: number;
  end: number;
  before: number;
  after: number;
}

export interface RowWindowOptions {
  scrollTop: number;
  viewportSize: number;
  overscan: number;
}

export interface RowLayout {
  setRows: (keys: readonly string[]) => void;
  measure: (key: string, size: number) => boolean;
  size: () => number;
  offsetOf: (index: number) => number;
  indexAt: (offset: number) => number;
  window: (options: RowWindowOptions) => RowWindow;
  placeAt: (scrollTop: number) => RowPlace | undefined;
  placeAmong: (place: RowPlace, next: readonly string[], viewportSize: number) => RowPlace;
  scrollTopFor: (place: RowPlace) => number | undefined;
  placeInView: (key: string, scrollTop: number, viewportSize: number) => RowPlace | undefined;
}

const spareSizes = 1000;

export const dropOldSizes = (sizes: Map<string, number>, keys: readonly string[]) => {
  if (sizes.size <= keys.length + spareSizes) return;
  const shown = new Set(keys);
  for (const key of sizes.keys()) if (!shown.has(key)) sizes.delete(key);
};

const roundSize = (size: number) => Math.round(size * 64) / 64;

export function createRowLayout({ estimate }: { estimate: number }): RowLayout {
  const measured = new Map<string, number>();
  let keys: readonly string[] = [];
  let indexes = new Map<string, number>();
  let sums = new Float64Array(1);

  const sizeOf = (key: string) => measured.get(key) ?? roundSize(estimate);

  const setRows = (next: readonly string[]) => {
    keys = next;
    dropOldSizes(measured, keys);
    indexes = new Map(keys.map((key, index) => [key, index]));
    sums = new Float64Array(keys.length + 1);
    for (let at = 1; at < sums.length; at += 1) {
      sums[at]! += sizeOf(keys[at - 1]!);
      const parent = at + (at & -at);
      if (parent < sums.length) sums[parent]! += sums[at]!;
    }
  };

  const measure = (key: string, given: number) => {
    const size = roundSize(given);
    const change = size - sizeOf(key);
    measured.set(key, size);
    const index = indexes.get(key);
    if (index === undefined || change === 0) return false;
    for (let at = index + 1; at < sums.length; at += at & -at) sums[at]! += change;
    return true;
  };

  const offsetOf = (index: number) => {
    let total = 0;
    for (let at = Math.min(index, keys.length); at > 0; at -= at & -at) total += sums[at]!;
    return total;
  };

  const indexAt = (offset: number) => {
    let index = 0;
    let left = offset;
    for (let step = 2 ** Math.floor(Math.log2(sums.length)); step >= 1; step /= 2) {
      const at = index + step;
      if (at < sums.length && sums[at]! <= left) {
        index = at;
        left -= sums[at]!;
      }
    }
    return Math.max(0, Math.min(index, keys.length - 1));
  };

  const size = () => offsetOf(keys.length);

  const placeAt = (scrollTop: number): RowPlace | undefined => {
    if (keys.length === 0) return undefined;
    const index = indexAt(scrollTop);
    return { key: keys[index]!, offset: scrollTop - offsetOf(index) };
  };

  return {
    setRows,
    measure,
    size,
    offsetOf,
    indexAt,
    window: ({ scrollTop, viewportSize, overscan }) => {
      if (keys.length === 0) return { start: 0, end: 0, before: 0, after: 0 };
      const start = Math.max(0, indexAt(scrollTop) - overscan);
      const end = Math.min(keys.length, indexAt(scrollTop + viewportSize) + 1 + overscan);
      return { start, end, before: offsetOf(start), after: size() - offsetOf(end) };
    },
    placeAt,
    placeInView: (key, scrollTop, viewportSize) => {
      const index = indexes.get(key);
      if (index === undefined) return undefined;
      const top = offsetOf(index);
      const bottom = offsetOf(index + 1);
      if (top >= scrollTop && bottom <= scrollTop + viewportSize) return placeAt(scrollTop);
      return { key, offset: -Math.max(0, (viewportSize - bottom + top) / 2) };
    },
    placeAmong: (place, next, viewportSize) => {
      const index = indexes.get(place.key);
      const held = new Set(next);
      if (index === undefined || held.has(place.key)) return place;
      const after = keys.findIndex((key, at) => at > index && held.has(key));
      const at = after === -1 ? keys.findLastIndex((key) => held.has(key)) : after;
      if (at === -1) return place;
      const offset = offsetOf(index) + place.offset - offsetOf(at);
      return { key: keys[at]!, offset: offset > -viewportSize ? offset : 0 };
    },
    scrollTopFor: ({ key, offset }) => {
      const index = indexes.get(key);
      if (index === undefined) return undefined;
      return Math.min(offsetOf(index) + offset, offsetOf(index + 1));
    },
  };
}
