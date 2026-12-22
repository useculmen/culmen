import type { AttentionRow } from "../../attention-inbox.ts";
import type { RunRow } from "../../run-tree.ts";
import { attentionItems, runTree, usageOf, type AttentionItem, type RunNode } from "./selectors.ts";
import type { RunsState } from "./state.ts";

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
