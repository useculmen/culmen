import { isSameReference, type Reference, type ReferenceStatus } from "../../reference.ts";
import type { Anchor } from "./events.ts";
import {
  addCosts,
  isRequestOpen,
  openRequests,
  type OpenRequest,
  type RunComment,
  type RunsState,
  type RunState,
  type RunUsage,
} from "./state.ts";

export interface RunNode {
  run: RunState;
  children: readonly RunNode[];
  openRequests: number;
}

export interface RequestItem extends OpenRequest {
  blocks: readonly string[];
}

const byStart = (a: RunState, b: RunState) => a.startedAt - b.startedAt;

export const ancestorsOf = ({ runs }: RunsState, id: string): string[] => {
  const seen = new Set([id]);
  let parentId = runs.get(id)?.parentId;
  while (parentId !== undefined && !seen.has(parentId) && runs.has(parentId)) {
    seen.add(parentId);
    parentId = runs.get(parentId)!.parentId;
  }
  return [...seen].slice(1);
};

export const childRuns = (state: RunsState) => {
  const children = new Map<string | undefined, RunState[]>();
  for (const run of [...state.runs.values()].toSorted(byStart)) {
    const { parentId } = run;
    const nested =
      parentId !== undefined &&
      state.runs.has(parentId) &&
      !ancestorsOf(state, parentId).concat(parentId).includes(run.id);
    const key = nested ? parentId : undefined;
    children.set(key, [...(children.get(key) ?? []), run]);
  }
  return (parentId?: string): readonly RunState[] => children.get(parentId) ?? [];
};

export const runTree = (state: RunsState, now: number): RunNode[] => {
  const runsUnder = childRuns(state);
  const nodesUnder = (parentId?: string): RunNode[] =>
    runsUnder(parentId).map((run) => {
      const nodes = nodesUnder(run.id);
      return {
        run,
        children: nodes,
        openRequests: nodes.reduce(
          (sum, node) => sum + node.openRequests,
          run.requests.filter((entry) => isRequestOpen(entry, now)).length,
        ),
      };
    });
  return nodesUnder();
};

export const requestItems = (state: RunsState, now: number): RequestItem[] => {
  const open = openRequests(state, now);
  const asking = new Set(open.map(({ runId }) => runId));
  const stuck = [...state.runs.values()].filter(
    ({ id, status }) => status === "waiting" && !asking.has(id),
  );
  const above = new Map(
    [...asking, ...stuck.map(({ id }) => id)].map((id) => [id, ancestorsOf(state, id)]),
  );
  return open
    .map((entry) => ({
      ...entry,
      blocks: stuck
        .filter(
          ({ id }) => above.get(entry.runId)!.includes(id) || above.get(id)!.includes(entry.runId),
        )
        .map(({ id }) => id),
    }))
    .toSorted(
      (a, b) =>
        b.blocks.length - a.blocks.length ||
        (a.expiresAt === b.expiresAt ? 0 : (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity)) ||
        a.at - b.at,
    );
};

export const usageOf = (state: RunsState, runId: string): RunUsage => {
  const own = state.runs.get(runId)?.usage ?? { tokens: 0, costs: {} };
  return [...state.runs.values()]
    .filter(({ id }) => ancestorsOf(state, id).includes(runId))
    .reduce<RunUsage>(
      (sum, { usage }) => ({
        ...sum,
        tokens: sum.tokens + usage.tokens,
        costs: addCosts(sum.costs, usage.costs),
      }),
      own,
    );
};

const stepLabel = (run: RunState, version: number | undefined, stepId: string) =>
  run.plans.find((plan) => plan.version === version)?.steps.find(({ id }) => id === stepId)?.label;

export const anchorStatus = (
  run: RunState,
  anchor: Anchor,
  statusOf: (reference: Reference) => ReferenceStatus = () => "missing",
): ReferenceStatus => {
  switch (anchor.type) {
    case "reference":
      return statusOf(anchor.reference);
    case "plan":
      return run.plans.at(-1)?.version === anchor.version
        ? "current"
        : run.plans.some(({ version }) => version === anchor.version)
          ? "outdated"
          : "missing";
    case "plan-step": {
      const now = stepLabel(run, run.plans.at(-1)?.version, anchor.stepId);
      if (now === undefined) return "missing";
      return stepLabel(run, anchor.version, anchor.stepId) === now ? "current" : "outdated";
    }
    case "message": {
      const message = run.messages.find(({ id }) => id === anchor.messageId);
      return message &&
        (anchor.partId === undefined || message.parts.some(({ id }) => id === anchor.partId))
        ? "current"
        : "missing";
    }
    case "artifact": {
      const versions = run.artifacts
        .filter(({ id }) => id === anchor.artifactId)
        .map(({ version }) => version);
      return !versions.includes(anchor.version)
        ? "missing"
        : anchor.version === Math.max(...versions)
          ? "current"
          : "outdated";
    }
  }
};

const isSameTarget = (a: Anchor, b: Anchor): boolean => {
  if (a.type === "plan") return b.type === "plan";
  if (a.type === "plan-step") return b.type === "plan-step" && a.stepId === b.stepId;
  if (a.type === "message")
    return b.type === "message" && a.messageId === b.messageId && a.partId === b.partId;
  if (a.type === "reference")
    return b.type === "reference" && isSameReference(a.reference, b.reference);
  return b.type === "artifact" && a.artifactId === b.artifactId;
};

export const commentsOn = (run: RunState, anchor: Anchor): RunComment[] =>
  run.comments.filter((comment) => isSameTarget(comment.anchor, anchor));
