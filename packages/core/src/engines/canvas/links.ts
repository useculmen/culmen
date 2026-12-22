import type { Flow, FlowConnection, FlowNode, FlowPort, FlowRules } from "./contract.ts";

export type LinkProblem =
  | "missing-node"
  | "missing-port"
  | "same-node"
  | "other-type"
  | "already-linked"
  | "port-full"
  | "makes-loop";

export interface FlowLinkEnds {
  output: FlowPort;
  input: FlowPort;
}

const portOf = (ports: readonly FlowPort[] | undefined, id: string | undefined) =>
  id === undefined ? ports?.[0] : ports?.find((port) => port.id === id);

export const flowKindOf = (
  { kinds }: Pick<FlowRules, "kinds">,
  { nodes }: Pick<Flow, "nodes">,
  id: string,
) => {
  const node = nodes.find((entry) => entry.id === id);
  return node && kinds.find((kind) => kind.id === node.kind);
};

export const flowLinkEnds = (
  flow: Flow,
  rules: Pick<FlowRules, "kinds">,
  { from, output, to, input }: FlowConnection,
): FlowLinkEnds | undefined => {
  const start = portOf(flowKindOf(rules, flow, from)?.outputs, output);
  const end = portOf(flowKindOf(rules, flow, to)?.inputs, input);
  return start && end && { output: start, input: end };
};

export const withoutLink = <N extends FlowNode>(flow: Flow<N>, id: string): Flow<N> => ({
  nodes: flow.nodes,
  links: flow.links.filter((link) => link.id !== id),
});

const leadsTo = ({ links }: Flow, from: string, to: string) => {
  const targets = Map.groupBy(links, (link) => link.from);
  const reached = new Set([from]);
  for (const id of reached) {
    if (id === to) return true;
    for (const link of targets.get(id) ?? []) reached.add(link.to);
  }
  return false;
};

export const linkProblem = (
  flow: Flow,
  rules: FlowRules,
  link: FlowConnection,
): LinkProblem | undefined => {
  const { from, to } = link;
  const hasNode = (id: string) => flow.nodes.some((node) => node.id === id);
  if (!hasNode(from) || !hasNode(to)) return "missing-node";
  const ends = flowLinkEnds(flow, rules, link);
  if (!ends) return "missing-port";
  if (from === to) return "same-node";
  const { output, input } = ends;
  if (output.type !== undefined && input.type !== undefined && output.type !== input.type)
    return "other-type";
  let going = 0;
  let coming = 0;
  for (const other of flow.links) {
    if (other.from !== from && other.to !== to) continue;
    const taken = flowLinkEnds(flow, rules, other);
    const sameOutput = other.from === from && taken?.output.id === output.id;
    const sameInput = other.to === to && taken?.input.id === input.id;
    if (sameOutput && sameInput) return "already-linked";
    if (sameOutput) going += 1;
    if (sameInput) coming += 1;
  }
  if (going >= (output.most ?? Infinity) || coming >= (input.most ?? Infinity)) return "port-full";
  return !rules.loops && leadsTo(flow, to, from) ? "makes-loop" : undefined;
};

export const unusedFlowId = (used: readonly { id: string }[], base: string) => {
  const ids = new Set(used.map(({ id }) => id));
  let id = base;
  for (let count = 2; ids.has(id); count += 1) id = `${base}-${count}`;
  return id;
};
