import { $PROXY } from "solid-js";

const isReactive = (value: unknown) =>
  typeof value === "object" && value !== null && $PROXY in value;

export const isReactiveList = (items: readonly unknown[]): boolean =>
  isReactive(items) || isReactive(items[0]);
