import { slideOf } from "../../slide.ts";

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
  keys: readonly string[];
  withRows: (keys: readonly string[]) => RowLayout;
  indexOf: (key: string) => number;
  measure: (key: string, size: number) => boolean;
  size: () => number;
  offsetOf: (index: number) => number;
  indexAt: (offset: number) => number;
  window: (options: RowWindowOptions) => RowWindow;
  placeAt: (scrollTop: number) => RowPlace | undefined;
  placeAmong: (place: RowPlace, next: RowLayout, viewportSize: number) => RowPlace;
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

interface RowSums {
  estimate: number;
  measured: Map<string, number>;
  indexes: Map<string, number>;
  sizes: Float64Array;
  sums: Float64Array;
  count: number;
}

const fillSums = (rows: RowSums, keys: readonly string[], from: number) => {
  const { indexes, measured, sizes, sums, estimate } = rows;
  for (let index = from; index < keys.length; index += 1) {
    const key = keys[index]!;
    const size = measured.get(key) ?? estimate;
    const at = rows.count + 1;
    let sum = size;
    for (let below = at - 1; below > at - (at & -at); below -= below & -below) sum += sums[below]!;
    sizes[at] = size;
    sums[at] = sum;
    indexes.set(key, rows.count);
    rows.count = at;
  }
};

const grown = (numbers: Float64Array, length: number) => {
  const next = new Float64Array(length);
  next.set(numbers);
  return next;
};

const addRows = (rows: RowSums, keys: readonly string[], from: number) => {
  const needed = rows.count + keys.length - from + 1;
  if (needed > rows.sums.length) {
    const length = Math.max(needed, Math.ceil(rows.count * 1.5));
    rows.sizes = grown(rows.sizes, length);
    rows.sums = grown(rows.sums, length);
  }
  fillSums(rows, keys, from);
};

const sumsOf = (
  keys: readonly string[],
  estimate: number,
  measured: Map<string, number>,
): RowSums => {
  dropOldSizes(measured, keys);
  const rows: RowSums = {
    estimate,
    measured,
    indexes: new Map(),
    sizes: new Float64Array(keys.length + 1),
    sums: new Float64Array(keys.length + 1),
    count: 0,
  };
  fillSums(rows, keys, 0);
  return rows;
};

const layoutOf = (rows: RowSums, keys: readonly string[], first: number): RowLayout => {
  const count = keys.length;
  const last = first + count;

  const sumTo = (index: number) => {
    let total = 0;
    for (let at = index; at > 0; at -= at & -at) total += rows.sums[at]!;
    return total;
  };

  const hidden = () => sumTo(first);

  const indexOf = (key: string) => {
    const at = rows.indexes.get(key);
    return at === undefined || at < first || at >= last ? -1 : at - first;
  };

  const withRows = (next: readonly string[]): RowLayout => {
    const slide = slideOf(keys, next);
    const added = slide ? next.slice(slide.kept) : [];
    const canSlide =
      slide !== undefined &&
      slide.dropped + slide.kept === count &&
      rows.count === last &&
      first + slide.dropped <= next.length + spareSizes &&
      added.every((key) => !rows.indexes.has(key));
    if (!canSlide) return layoutOf(sumsOf(next, rows.estimate, rows.measured), next, 0);
    dropOldSizes(rows.measured, next);
    addRows(rows, next, slide.kept);
    return layoutOf(rows, next, first + slide.dropped);
  };

  const measure = (key: string, given: number) => {
    const size = roundSize(given);
    rows.measured.set(key, size);
    const index = indexOf(key);
    if (index === -1) return false;
    const change = size - rows.sizes[first + index + 1]!;
    if (change === 0) return false;
    rows.sizes[first + index + 1] = size;
    for (let at = first + index + 1; at <= rows.count; at += at & -at) rows.sums[at]! += change;
    return true;
  };

  const offsetOf = (index: number) => sumTo(first + Math.min(index, count)) - hidden();

  const indexAt = (offset: number) => {
    let index = 0;
    let left = offset + hidden();
    for (let step = 2 ** Math.floor(Math.log2(rows.count + 1)); step >= 1; step /= 2) {
      const at = index + step;
      if (at <= rows.count && rows.sums[at]! <= left) {
        index = at;
        left -= rows.sums[at]!;
      }
    }
    return Math.max(0, Math.min(index - first, count - 1));
  };

  const size = () => offsetOf(count);

  const placeAt = (scrollTop: number): RowPlace | undefined => {
    if (count === 0) return undefined;
    const index = indexAt(scrollTop);
    return { key: keys[index]!, offset: scrollTop - offsetOf(index) };
  };

  return {
    keys,
    withRows,
    indexOf,
    measure,
    size,
    offsetOf,
    indexAt,
    window: ({ scrollTop, viewportSize, overscan }) => {
      if (count === 0) return { start: 0, end: 0, before: 0, after: 0 };
      const start = Math.max(0, indexAt(scrollTop) - overscan);
      const end = Math.min(count, indexAt(scrollTop + viewportSize) + 1 + overscan);
      return { start, end, before: offsetOf(start), after: size() - offsetOf(end) };
    },
    placeAt,
    placeInView: (key, scrollTop, viewportSize) => {
      const index = indexOf(key);
      if (index === -1) return undefined;
      const top = offsetOf(index);
      const bottom = offsetOf(index + 1);
      if (top >= scrollTop && bottom <= scrollTop + viewportSize) return placeAt(scrollTop);
      return { key, offset: -Math.max(0, (viewportSize - bottom + top) / 2) };
    },
    placeAmong: (place, next, viewportSize) => {
      const index = indexOf(place.key);
      const isHeld = (key: string) => next.indexOf(key) !== -1;
      if (index === -1 || isHeld(place.key)) return place;
      const after = keys.findIndex((key, at) => at > index && isHeld(key));
      const at = after === -1 ? keys.findLastIndex(isHeld) : after;
      if (at === -1) return place;
      const offset = offsetOf(index) + place.offset - offsetOf(at);
      return { key: keys[at]!, offset: offset > -viewportSize ? offset : 0 };
    },
    scrollTopFor: ({ key, offset }) => {
      const index = indexOf(key);
      if (index === -1) return undefined;
      return Math.min(offsetOf(index) + offset, offsetOf(index + 1));
    },
  };
};

export const createRowLayout = ({ estimate }: { estimate: number }): RowLayout =>
  layoutOf(sumsOf([], roundSize(estimate), new Map()), [], 0);

export type RowKeys = <T>(items: readonly T[], itemKey: (item: T) => string) => readonly string[];

export const createRowKeys = (): RowKeys => {
  let items: readonly unknown[] = [];
  let itemKey: unknown;
  let keys: readonly string[] = [];
  return (nextItems, nextKey) => {
    const slide = nextKey === itemKey ? slideOf(items, nextItems) : undefined;
    const isKnown = slide !== undefined && nextKey(nextItems[0]!) === keys[slide.dropped];
    if (isKnown && nextItems === items) return keys;
    keys = isKnown
      ? keys
          .slice(slide.dropped, slide.dropped + slide.kept)
          .concat(nextItems.slice(slide.kept).map((item) => nextKey(item)))
      : nextItems.map((item) => nextKey(item));
    items = nextItems;
    itemKey = nextKey;
    return keys;
  };
};
