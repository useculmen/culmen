import { sameValue } from "../../same-value.ts";
import type { FlowChange, FlowLinkPatch } from "./change.ts";
import type { Flow, FlowLink, FlowNode, FlowRules } from "./contract.ts";
import { flowEditResult, type FlowEditResult } from "./edit.ts";
import { flowLinkEnds, linkProblem, unusedFlowId } from "./links.ts";

type Together<T> = readonly (readonly (keyof T)[])[];

const nodePlace: Together<FlowNode> = [["x", "y"]];

const linkEnds: Together<FlowLink> = [
  ["from", "output"],
  ["to", "input"],
];

const restoreFields = <T extends object>(
  now: T,
  { before, after }: { before: T; after: T },
  together: Together<T>,
): T => {
  const restored = { ...now };
  const grouped = new Set(together.flat());
  const names = new Set([...Object.keys(before), ...Object.keys(after)] as (keyof T)[]);
  const alone = [...names].filter((name) => !grouped.has(name)).map((name) => [name]);
  for (const fields of [...together, ...alone]) {
    const isSame = (a: T, b: T) => fields.every((name) => sameValue(a[name], b[name]));
    if (isSame(before, after) || !isSame(now, after)) continue;
    for (const name of fields)
      if (Object.hasOwn(before, name)) restored[name] = before[name];
      else delete restored[name];
  }
  return restored;
};

const keepEnds = (link: FlowLink, { from, output, to, input }: FlowLink): FlowLink => {
  const { output: _output, input: _input, ...rest } = link;
  return {
    ...rest,
    from,
    to,
    ...(output !== undefined && { output }),
    ...(input !== undefined && { input }),
  };
};

const sameEnds = (a: FlowLink, b: FlowLink) => linkEnds.flat().every((name) => a[name] === b[name]);

interface Returning {
  patch: FlowLinkPatch;
  link: FlowLink;
  now?: FlowLink;
}

const undoLinks = <N extends FlowNode>(
  { nodes, links }: Flow<N>,
  rules: FlowRules,
  patches: readonly FlowLinkPatch[],
): FlowLink[] => {
  const byId = new Map(patches.map((patch) => [patch.id, patch]));
  const settled: FlowLink[] = [];
  let returning: Returning[] = [];
  const order: string[] = [];
  for (const now of links) {
    const patch = byId.get(now.id);
    if (patch?.type === "added" && sameValue(now, patch.after)) continue;
    order.push(now.id);
    const link = patch?.type === "changed" ? restoreFields(now, patch, linkEnds) : now;
    if (patch && !sameEnds(link, now)) returning.push({ patch, link, now });
    else settled.push(link);
  }
  for (const patch of patches) {
    if (patch.type !== "removed") continue;
    const id = unusedFlowId([...links, ...returning.map(({ link }) => link)], patch.id);
    order.splice(patch.index, 0, id);
    returning.push({ patch, link: { ...patch.before, id } });
  }

  for (;;) {
    const placed = [...settled];
    const fits = ({ patch, link }: Returning) => {
      const problem = linkProblem({ nodes, links: placed }, rules, link);
      return problem === undefined || problem === patch.problemBefore;
    };
    let stays: Returning | undefined;
    for (const entry of returning) {
      if (fits(entry)) {
        placed.push(entry.link);
      } else if (entry.now) stays ??= entry;
    }
    if (!stays) {
      const placedById = new Map(placed.map((link) => [link.id, link]));
      return order.flatMap((id) => placedById.get(id) ?? []);
    }
    settled.push(keepEnds(stays.link, stays.now!));
    returning = returning.filter((entry) => entry !== stays);
  }
};

const withKindsInUse = <N extends FlowNode>(
  nodes: readonly N[],
  flow: Flow<N>,
  links: readonly FlowLink[],
  rules: FlowRules,
): N[] => {
  const before = new Map(flow.nodes.map((node) => [node.id, node]));
  const broken = new Set(
    links
      .filter((link) => flow.links.includes(link))
      .filter(
        (link) => flowLinkEnds(flow, rules, link) && !flowLinkEnds({ nodes, links }, rules, link),
      )
      .flatMap(({ from, to }) => [from, to]),
  );
  return nodes.map((node) => {
    const kind = before.get(node.id)?.kind;
    return kind !== undefined && kind !== node.kind && broken.has(node.id)
      ? { ...node, kind }
      : node;
  });
};

export const undoFlowChange = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  change: FlowChange<N>,
): FlowEditResult<N> => {
  const patches = new Map(change.nodes.map((patch) => [patch.id, patch]));
  const restored = flow.nodes.map((node) => {
    const patch = patches.get(node.id);
    return patch?.type === "changed" ? restoreFields(node, patch, nodePlace) : node;
  });
  for (const patch of change.nodes)
    if (patch.type === "removed" && !flow.nodes.some(({ id }) => id === patch.id))
      restored.splice(patch.index, 0, patch.before);

  const untouched = flow.links.filter(({ id }) => !change.links.some((patch) => patch.id === id));
  const nodes = withKindsInUse(restored, flow, untouched, rules);
  const links = undoLinks({ nodes, links: flow.links }, rules, change.links);
  const linked = new Set(links.flatMap(({ from, to }) => [from, to]));
  const isUntouched = (node: N) => {
    const patch = patches.get(node.id);
    if (patch?.type !== "added" || linked.has(node.id)) return false;
    const { x, y } = patch.after;
    return sameValue({ ...node, x, y }, patch.after);
  };
  return flowEditResult(flow, rules, { nodes: nodes.filter((node) => !isUntouched(node)), links });
};
