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

const outlineOf = (value: unknown): string => {
  if (typeof value !== "object" || value === null) return `${typeof value} ${String(value)}`;
  if (!isPlain(value)) return "";
  return Object.keys(value)
    .toSorted()
    .map((key) => {
      const part = value[key];
      return typeof part === "object" ? key : `${key} ${typeof part} ${String(part)}`;
    })
    .join("\n");
};

export const keepEqualItems = <T>(last: readonly T[] | undefined, next: readonly T[]): T[] => {
  const known = new Set(last);
  const given = new Set(next);
  const unused = Map.groupBy(last?.filter((item) => !given.has(item)) ?? [], outlineOf);
  return next.map((item) => {
    if (known.has(item)) return item;
    const alike = unused.get(outlineOf(item)) ?? [];
    const at = alike.findIndex((candidate) => Object.is(keepEqual(candidate, item), candidate));
    return at < 0 ? item : alike.splice(at, 1)[0]!;
  });
};
