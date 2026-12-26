import type { Nested } from "./contract.ts";

export interface Found<T> {
  item: T;
  index: number;
  siblings: readonly T[];
  parents: readonly T[];
}

export const find = <T extends Nested<T>>(
  items: readonly T[],
  value: string,
  parents: readonly T[] = [],
): Found<T> | undefined => {
  for (const [index, item] of items.entries()) {
    if (item.value === value) return { item, index, siblings: items, parents };
    const found = item.children && find(item.children, value, [...parents, item]);
    if (found) return found;
  }
  return undefined;
};

export const parentOf = ({ parents }: Found<{ value: string }>) => parents.at(-1)?.value ?? null;
