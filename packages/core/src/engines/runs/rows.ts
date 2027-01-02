import { newestVersion, type ArtifactRow, type ArtifactVersionRow } from "../../artifact-panel.ts";
import type { RequestRow } from "../../request-inbox.ts";
import type { PlanComment, PlanReviewStatus, PlanVersion } from "../../plan-review.ts";
import type { RunSpan, RunTimelineRow } from "../../run-timeline.ts";
import type { RunRow } from "../../run-tree.ts";
import type { ApprovalDecision, ApprovalOption, ArtifactRef } from "./events.ts";
import {
  anchorStatus,
  requestItems,
  childRuns,
  runTree,
  usageOf,
  type RequestItem,
  type RunNode,
} from "./selectors.ts";
import {
  isRequestOpen,
  isRunEnded,
  type RequestState,
  type RunsState,
  type RunState,
  type StatusChange,
} from "./state.ts";

export interface UsageRow {
  used: number;
  limit: number;
  format?: Intl.NumberFormatOptions;
}

export const requestRowId = (runId: string, requestId: string) =>
  JSON.stringify([runId, requestId]);

export const requestFromRowId = (rowId: string): { runId: string; requestId: string } => {
  const [runId, requestId] = JSON.parse(rowId) as [string, string];
  return { runId, requestId };
};

export const requestRows = (
  state: RunsState,
  now: number,
  noteOf?: (item: RequestItem) => string | undefined,
): RequestRow[] =>
  requestItems(state, now).map((item) => {
    const { request, runId, blocks } = item;
    const agent = state.runs.get(runId)?.agentId;
    const description = request.kind === "approval" ? request.description : undefined;
    const note = noteOf?.(item);
    return {
      id: requestRowId(runId, request.id),
      title: request.title,
      kind: request.kind,
      blocks: blocks.length,
      ...(agent === undefined ? {} : { agent }),
      ...(description === undefined ? {} : { description }),
      ...(note === undefined ? {} : { note }),
    };
  });

const runRow = ({ run, children, openRequests }: RunNode): RunRow => ({
  id: run.id,
  title: run.title ?? run.id,
  status: run.status,
  waiting: openRequests,
  ...(run.agentId === undefined ? {} : { agent: run.agentId }),
  ...(children.length === 0 ? {} : { children: children.map(runRow) }),
});

export const runRows = (state: RunsState, now: number): RunRow[] => runTree(state, now).map(runRow);

const spansOf = (statuses: readonly StatusChange[]): RunSpan[] =>
  statuses.flatMap(({ status, at }, index) => {
    if (status === "idle" || status === "done" || status === "canceled") return [];
    const end = statuses[index + 1]?.at ?? (status === "failed" ? at : undefined);
    return [{ status, start: at, ...(end === undefined ? {} : { end }) }];
  });

const endedWithRun = (call: readonly StatusChange[], run: RunState): readonly StatusChange[] => {
  const last = call.at(-1)!;
  if (isRunEnded(last.status)) return call;
  const end =
    run.statuses.find(({ status, at }) => isRunEnded(status) && at >= last.at) ??
    (isRunEnded(run.status) ? last : undefined);
  return end ? [...call, { status: "canceled", at: end.at }] : call;
};

const toolCallRows = (run: RunState): RunTimelineRow[] => {
  const tools = new Map(
    run.messages.flatMap(({ parts }) =>
      parts.flatMap((part) => (part.type === "tool-call" ? [[part.id, part.tool] as const] : [])),
    ),
  );
  return run.toolCalls.flatMap(({ id, statuses: own }) => {
    const title = tools.get(id);
    if (title === undefined) return [];
    const statuses = endedWithRun(own, run);
    return [
      {
        id: JSON.stringify([run.id, id]),
        title,
        kind: "tool-call",
        status: statuses.at(-1)!.status,
        start: statuses[0]!.at,
        spans: spansOf(statuses),
      },
    ];
  });
};

export const runTimelineRows = (state: RunsState): RunTimelineRow[] => {
  const runsUnder = childRuns(state);
  const rowsUnder = (parentId?: string): RunTimelineRow[] =>
    runsUnder(parentId).map((run) => {
      const children = [...toolCallRows(run), ...rowsUnder(run.id)].toSorted(
        (a, b) => a.start - b.start,
      );
      return {
        id: run.id,
        title: run.title ?? run.id,
        kind: "run",
        status: run.status,
        start: run.statuses[0]!.at,
        spans: spansOf(run.statuses),
        ...(run.agentId === undefined ? {} : { agent: run.agentId }),
        ...(children.length === 0 ? {} : { children }),
      };
    });
  return rowsUnder();
};

export const toolCallDuration = (
  { toolCalls }: Pick<RunState, "toolCalls">,
  calls: readonly { id: string }[],
): number | undefined => {
  const timings = calls.map(({ id }) => toolCalls.findLast((timing) => timing.id === id)?.statuses);
  const spans: RunSpan[] = [];
  for (const statuses of timings) {
    if (!statuses || isRunEnded(statuses[0]!.status) || !isRunEnded(statuses.at(-1)!.status))
      return undefined;
    spans.push(...spansOf(statuses).filter(({ status }) => status === "running"));
  }
  let busy = 0;
  let until = -Infinity;
  for (const { start, end = start } of spans.toSorted((a, b) => a.start - b.start)) {
    busy += Math.max(0, end - Math.max(start, until));
    until = Math.max(until, end);
  }
  return calls.length === 0 ? undefined : busy / 1000;
};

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
  status: PlanReviewStatus;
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
  return {
    requestId: request.id,
    title: request.title,
    versions: run.plans.map(({ version, steps }) => ({
      version,
      steps: steps.map(({ id, label }) => ({ id, label })),
    })),
    comments: planComments(run, timeOf),
    status: closed?.how ?? (isRequestOpen(entry, now) ? "open" : "expired"),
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
