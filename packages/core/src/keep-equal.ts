const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

export const keepEqual = <T>(last: unknown, next: T): T => {
  if (Object.is(last, next)) return next;
  if (Array.isArray(last) && Array.isArray(next)) {
    const kept = next.map((item, index) => keepEqual(last[index], item));
    return last.length === kept.length && kept.every((item, index) => Object.is(item, last[index]))
      ? (last as T)
      : (kept as T);
  }
  if (!isPlain(last) || !isPlain(next)) return next;
  const keys = Object.keys(next);
  const kept = Object.fromEntries(keys.map((key) => [key, keepEqual(last[key], next[key])]));
  return keys.length === Object.keys(last).length &&
    keys.every((key) => Object.hasOwn(last, key) && Object.is(kept[key], last[key]))
    ? (last as T)
    : (kept as T);
};
