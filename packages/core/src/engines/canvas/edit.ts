import { compareFlows, isEmptyChange, type FlowChange } from "./change.ts";
import type { Flow, FlowConnection, FlowLink, FlowNode, FlowRules } from "./contract.ts";
import { flowLinkEnds, linkProblem, unusedFlowId, withoutLink, type LinkProblem } from "./links.ts";

export type FlowProblem = LinkProblem | "missing-link" | "missing-kind" | "used-id" | "no-change";

export type FlowEdit<N extends FlowNode = FlowNode> =
  | { type: "add"; node: N; links?: readonly NewFlowLink[] }
  | { type: "move"; nodes: readonly Pick<FlowNode, "id" | "x" | "y">[] }
  | { type: "connect"; link: NewFlowLink }
  | { type: "reconnect"; link: string; ends: FlowConnection }
  | { type: "remove"; nodes?: readonly string[]; links?: readonly string[] };

export type NewFlowLink = Omit<FlowLink, "id"> & { id?: string };

export type FlowEditResult<N extends FlowNode = FlowNode> =
  | { flow: Flow<N>; change: FlowChange<N> }
  | { problem: FlowProblem };

export const flowEditResult = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  next: Flow<N>,
): FlowEditResult<N> => {
  const change = compareFlows(rules, flow, next);
  return isEmptyChange(change) ? { problem: "no-change" } : { flow: next, change };
};

const connect = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  link: NewFlowLink,
): Flow<N> | FlowProblem => {
  if (flow.links.some(({ id }) => id === link.id)) return "used-id";
  const problem = linkProblem(flow, rules, link);
  if (problem) return problem;
  const { output, input } = flowLinkEnds(flow, rules, link)!;
  const id = link.id ?? unusedFlowId(flow.links, `${link.from}-${link.to}`);
  return {
    nodes: flow.nodes,
    links: [...flow.links, { ...link, id, output: output.id, input: input.id }],
  };
};

const edited = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  edit: FlowEdit<N>,
): Flow<N> | FlowProblem => {
  if (edit.type === "connect") return connect(flow, rules, edit.link);
  if (edit.type === "reconnect") {
    const { link: id, ends } = edit;
    const at = flow.links.findIndex((link) => link.id === id);
    if (at < 0) return "missing-link";
    const problem = linkProblem(withoutLink(flow, id), rules, ends);
    if (problem) return problem;
    const { output, input } = flowLinkEnds(flow, rules, ends)!;
    const { from, to } = ends;
    const link = { ...flow.links[at]!, from, output: output.id, to, input: input.id };
    return { nodes: flow.nodes, links: flow.links.with(at, link) };
  }
  if (edit.type === "add") {
    const { node, links = [] } = edit;
    if (!rules.kinds.some(({ id }) => id === node.kind)) return "missing-kind";
    if (flow.nodes.some(({ id }) => id === node.id)) return "used-id";
    let next: Flow<N> = { nodes: [...flow.nodes, node], links: flow.links };
    for (const link of links) {
      const linked = connect(next, rules, link);
      if (typeof linked === "string") return linked;
      next = linked;
    }
    return next;
  }
  const known = new Set(flow.nodes.map(({ id }) => id));
  if (edit.type === "move") {
    if (edit.nodes.some(({ id }) => !known.has(id))) return "missing-node";
    const places = new Map(edit.nodes.map(({ id, x, y }) => [id, { x, y }]));
    const nodes = flow.nodes.map((node) => {
      const place = places.get(node.id);
      return place ? { ...node, ...place } : node;
    });
    return { nodes, links: flow.links };
  }
  const nodes = new Set(edit.nodes);
  const links = new Set(edit.links);
  if ([...nodes].some((id) => !known.has(id))) return "missing-node";
  if ([...links].some((id) => !flow.links.some((link) => link.id === id))) return "missing-link";
  return {
    nodes: flow.nodes.filter(({ id }) => !nodes.has(id)),
    links: flow.links.filter(
      ({ id, from, to }) => !links.has(id) && !nodes.has(from) && !nodes.has(to),
    ),
  };
};

export const editFlow = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  edit: FlowEdit<N>,
): FlowEditResult<N> => {
  const next = edited(flow, rules, edit);
  return typeof next === "string" ? { problem: next } : flowEditResult(flow, rules, next);
};
