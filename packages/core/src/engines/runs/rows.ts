import { newestVersion, type ArtifactRow, type ArtifactVersionRow } from "../../artifact-panel.ts";
import type { AttentionRow } from "../../attention-inbox.ts";
import type { PlanComment, PlanReviewState, PlanVersion } from "../../plan-review.ts";
import type { RunRow } from "../../run-tree.ts";
import type { ApprovalDecision, ApprovalOption, ArtifactRef } from "./events.ts";
import {
  anchorStatus,
  attentionItems,
  runTree,
  usageOf,
  type AttentionItem,
  type RunNode,
} from "./selectors.ts";
import { isRequestOpen, type RequestState, type RunsState, type RunState } from "./state.ts";

export interface UsageRow {
  used: number;
  limit: number;
  format?: Intl.NumberFormatOptions;
}

export const attentionRowId = (runId: string, requestId: string) =>
  JSON.stringify([runId, requestId]);

export const attentionRows = (
  state: RunsState,
  now: number,
  noteOf?: (item: AttentionItem) => string | undefined,
): AttentionRow[] =>
  attentionItems(state, now).map((item) => {
    const { request, runId, blocks } = item;
    const agent = state.runs.get(runId)?.agentId;
    const detail = request.kind === "approval" ? request.detail : undefined;
    const note = noteOf?.(item);
    return {
      id: attentionRowId(runId, request.id),
      title: request.title,
      kind: request.kind,
      blocks: blocks.length,
      ...(agent === undefined ? {} : { agent }),
      ...(detail === undefined ? {} : { detail }),
      ...(note === undefined ? {} : { note }),
    };
  });

const runRow = ({ run, children, openRequests }: RunNode): RunRow => ({
  id: run.id,
  title: run.title ?? run.id,
  state: run.status,
  waiting: openRequests,
  ...(run.agentId === undefined ? {} : { agent: run.agentId }),
  ...(children.length === 0 ? {} : { children: children.map(runRow) }),
});

export const runRows = (state: RunsState, now: number): RunRow[] => runTree(state, now).map(runRow);

const currencyCode = /^[a-z]{3}$/i;

export const usageRow = (
  state: RunsState,
  runId: string,
  { limit, currency }: { limit: number; currency?: string },
): UsageRow => {
  const { tokens, costs } = usageOf(state, runId);
  if (currency === undefined) return { used: tokens, limit };
  const used = costs[currency] ?? 0;
  return currencyCode.test(currency)
    ? { used, limit, format: { style: "currency", currency } }
    : { used, limit };
};

export interface PlanReviewRow {
  requestId: string;
  title: string;
  versions: PlanVersion[];
  comments: PlanComment[];
  state: PlanReviewState;
  decision?: ApprovalDecision;
  options?: readonly ApprovalOption[];
}

const planVersionAsked = ({ request }: RequestState) =>
  request.kind === "approval" && request.about?.type === "plan" ? request.about.version : undefined;

const planComments = (run: RunState, timeOf?: (at: number) => string): PlanComment[] =>
  run.comments.flatMap(({ id, at, anchor, body, by, resolved }) => {
    if (anchor.type !== "plan" && anchor.type !== "plan-step") return [];
    const isOutdated = anchorStatus(run, anchor) !== "current";
    const label =
      anchor.type === "plan-step" && isOutdated
        ? run.plans
            .find(({ version }) => version === anchor.version)
            ?.steps.find((step) => step.id === anchor.stepId)?.label
        : undefined;
    return [
      {
        id,
        author: by.name ?? by.id,
        body,
        ...(timeOf && { time: timeOf(at) }),
        ...(by.kind === "agent" && { agent: true }),
        ...(anchor.type === "plan-step" && { stepId: anchor.stepId }),
        ...(label !== undefined && { quote: label }),
        ...(resolved && { resolved: true }),
        ...(isOutdated && { outdated: true }),
      },
    ];
  });

export const planReviewRow = (
  state: RunsState,
  runId: string,
  now: number,
  timeOf?: (at: number) => string,
): PlanReviewRow | undefined => {
  const run = state.runs.get(runId);
  const entry = run?.requests.findLast((other) => planVersionAsked(other) !== undefined);
  if (!run || entry?.request.kind !== "approval") return undefined;
  const { request, closed } = entry;
  const answer = closed?.answer;
  const isCurrent = planVersionAsked(entry) === run.plans.at(-1)?.version;
  return {
    requestId: request.id,
    title: request.title,
    versions: run.plans.map(({ version, steps }) => ({
      version,
      steps: steps.map(({ id, label }) => ({ id, label })),
    })),
    comments: planComments(run, timeOf),
    state:
      closed?.how ?? (!isRequestOpen(entry, now) ? "expired" : isCurrent ? "open" : "withdrawn"),
    ...(answer?.kind === "approval" && { decision: answer.decision }),
    ...(request.options && { options: request.options }),
  };
};

export const artifactRows = (
  state: RunsState,
  runId: string,
  detailsOf?: (artifact: ArtifactRef) => Omit<ArtifactVersionRow, "version"> | undefined,
): ArtifactRow[] => {
  const versions = Map.groupBy(state.runs.get(runId)?.artifacts ?? [], ({ id }) => id);
  return [...versions].map(([id, refs]) => {
    const rows = refs.map((ref) => ({ ...detailsOf?.(ref), version: ref.version }));
    const newest = newestVersion({ versions: rows })?.version;
    const { title, kind } = refs.find(({ version }) => version === newest)!;
    return { id, title, kind, versions: rows };
  });
};
