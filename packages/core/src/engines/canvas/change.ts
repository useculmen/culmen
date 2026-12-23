import { sameValue } from "../../same-value.ts";
import type { Flow, FlowLink, FlowNode, FlowRules } from "./contract.ts";
import { linkProblem, withoutLink, type LinkProblem } from "./links.ts";

export type FlowPatch<T extends { id: string }> =
  | { type: "added"; id: string; after: T }
  | { type: "removed"; id: string; before: T; index: number }
  | { type: "changed"; id: string; before: T; after: T };

export interface FlowChange<N extends FlowNode = FlowNode> {
  nodes: readonly FlowPatch<N>[];
  links: readonly FlowLinkPatch[];
}

export type FlowLinkPatch = FlowPatch<FlowLink> & { problemBefore?: LinkProblem };

const byId = <T extends { id: string }>(items: readonly T[]) =>
  new Map(items.map((item) => [item.id, item]));

const compare = <T extends { id: string }>(
  before: readonly T[],
  after: readonly T[],
): FlowPatch<T>[] => {
  const earlier = byId(before);
  const later = byId(after);
  return [
    ...before.flatMap((item, index): FlowPatch<T>[] => {
      const { id } = item;
      const next = later.get(id);
      if (!next) return [{ type: "removed", id, before: item, index }];
      return sameValue(item, next) ? [] : [{ type: "changed", id, before: item, after: next }];
    }),
    ...after.flatMap((item): FlowPatch<T>[] =>
      earlier.has(item.id) ? [] : [{ type: "added", id: item.id, after: item }],
    ),
  ];
};

export const compareFlows = <N extends FlowNode>(
  rules: FlowRules,
  before: Flow<N>,
  after: Flow<N>,
): FlowChange<N> => ({
  nodes: compare(before.nodes, after.nodes),
  links: compare(before.links, after.links).map((patch): FlowLinkPatch => {
    if (patch.type === "added") return patch;
    const problemBefore = linkProblem(withoutLink(before, patch.id), rules, patch.before);
    return problemBefore ? { ...patch, problemBefore } : patch;
  }),
});

export const isEmptyChange = ({ nodes, links }: FlowChange): boolean =>
  nodes.length === 0 && links.length === 0;

const units = [
  ["x", "y"],
  ["from", "output", "to", "input"],
];

const indexes = new WeakMap<readonly object[], ReadonlyMap<string, object>>();

const indexOf = <T extends { id: string }>(items: readonly T[]) => {
  const index = indexes.get(items) ?? byId(items);
  indexes.set(items, index);
  return index as ReadonlyMap<string, T>;
};

const partOf = <T extends { id: string }>(items: readonly T[], patches: readonly FlowPatch<T>[]) =>
  patches.map((patch) => {
    const item = indexOf(items).get(patch.id);
    if (patch.type !== "changed") return item !== undefined;
    const { before, after } = patch;
    const names = Object.keys({ ...before, ...after }) as (keyof T & string)[];
    return names
      .filter((name) => !sameValue(before[name], after[name]))
      .flatMap((name) => units.find((unit) => unit.includes(name)) ?? [name])
      .map((name) => item?.[name as keyof T]);
  });

export const changedPart = <N extends FlowNode>(
  { nodes, links }: Flow<N>,
  change: FlowChange<N>,
): unknown => [partOf(nodes, change.nodes), partOf<FlowLink>(links, change.links)];
