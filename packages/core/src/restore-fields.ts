import { sameValue } from "./same-value.ts";

export type Together<T> = readonly (readonly (keyof T)[])[];

export const restoreFields = <T extends object>(
  now: T,
  { before, after }: { before: Partial<T>; after: Partial<T> },
  together: Together<T>,
): T => {
  const restored = { ...now };
  const grouped = new Set(together.flat());
  const names = new Set([...Object.keys(before), ...Object.keys(after)] as (keyof T)[]);
  const alone = [...names].filter((name) => !grouped.has(name)).map((name) => [name]);
  for (const fields of [...together, ...alone]) {
    const isSame = (a: Partial<T>, b: Partial<T>) =>
      fields.every((name) => sameValue(a[name], b[name]));
    if (isSame(before, after) || !isSame(now, after)) continue;
    for (const name of fields)
      if (Object.hasOwn(before, name)) restored[name] = before[name]!;
      else delete restored[name];
  }
  return restored;
};
