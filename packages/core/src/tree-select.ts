import {
  createTreeCollection,
  toggleTreeChecked,
  treeCheckedStates,
  treeDataNodes,
  type TreeItemData,
} from "@ui-sdk/core/tree";
import { formatList } from "./format.ts";
import type { treeSelectMessages } from "./messages/tree-select.ts";
import type { TranslateGroup } from "./translate.ts";

export type TreeSelectValue = string | readonly string[] | null;

export const chosenValues = (value: TreeSelectValue): readonly string[] =>
  value === null ? [] : typeof value === "string" ? [value] : [...new Set(value)];

export const createTreeChoices = (items: readonly TreeItemData[]) => {
  const nodes = treeDataNodes(items);
  const labels = new Map(nodes.map(({ key, item }) => [key, item.label]));
  const disabled = new Set(nodes.flatMap(({ key, item }) => (item.disabled ? [key] : [])));
  const tree = createTreeCollection(nodes);
  const labelOf = (value: string) => labels.get(value) ?? value;
  const unknownIn = (value: TreeSelectValue) => chosenValues(value).filter((key) => !tree.has(key));
  return {
    isBranch: tree.isBranch,
    withUnknown: (value: TreeSelectValue, next: readonly string[]) =>
      chosenValues([...next, ...unknownIn(value)]),
    namesOf: (value: TreeSelectValue): string[] => {
      const chosen = chosenValues(value);
      if (typeof value === "string" || chosen.length === 0) return chosen.map(labelOf);
      const stateOf = treeCheckedStates(tree, chosen);
      const namesIn = (keys: readonly string[]): string[] =>
        keys.flatMap((key) => {
          const state = stateOf(key);
          if (state === true) return [labelOf(key)];
          return state === false ? [] : namesIn(tree.children(key));
        });
      return [...namesIn(tree.children(null)), ...unknownIn(value)];
    },
    openFor: (value: TreeSelectValue, open: readonly string[]): string[] => {
      const first = chosenValues(value).find((key) => tree.has(key));
      const above = first === undefined ? [] : tree.ancestors(first);
      return [...new Set([...open, ...above])];
    },
    toggle: (value: TreeSelectValue, key: string) =>
      toggleTreeChecked(tree, chosenValues(value), key, {
        checkable: (other) => !disabled.has(other),
      }),
  };
};

export type TreeChoices = ReturnType<typeof createTreeChoices>;

const mostNames = 2;

export const describeChosen = (
  names: readonly string[],
  t: TranslateGroup<typeof treeSelectMessages>,
  locale: string | undefined,
  isWhole: boolean,
): string => {
  const hidden = names.length - mostNames;
  return formatList(
    isWhole || hidden <= 0
      ? names
      : [...names.slice(0, mostNames), t("treeSelect.more", { count: hidden })],
    locale,
  );
};

export const firstChosenRow = (popup: HTMLElement | null | undefined) => {
  const row = (state: string) => popup?.querySelector<HTMLElement>(`[role="treeitem"]${state}`);
  const found =
    row(':is([aria-selected="true"], [aria-checked="true"])') ?? row('[tabindex="0"]') ?? null;
  found?.scrollIntoView({ block: "center" });
  return found;
};
