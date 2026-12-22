const chunk = 500;

function* merge<I>(
  left: readonly I[],
  right: readonly I[],
  compare: (a: I, b: I) => number,
): Generator<void, I[]> {
  const merged: I[] = [];
  let l = 0;
  let r = 0;
  while (l < left.length && r < right.length) {
    merged.push(compare(left[l]!, right[r]!) <= 0 ? left[l++]! : right[r++]!);
    if (merged.length % chunk === 0) yield;
  }
  while (l < left.length) merged.push(left[l++]!);
  while (r < right.length) merged.push(right[r++]!);
  return merged;
}

export function* sortInSteps<I>(
  items: readonly I[],
  compare: (a: I, b: I) => number,
): Generator<void, readonly I[]> {
  if (items.length <= chunk) return items.toSorted(compare);
  const middle = items.length >> 1;
  const left = yield* sortInSteps(items.slice(0, middle), compare);
  yield;
  const right = yield* sortInSteps(items.slice(middle), compare);
  return yield* merge(left, right, compare);
}
