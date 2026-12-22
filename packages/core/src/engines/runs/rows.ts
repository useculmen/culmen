import type { AttentionRow } from "../../attention-inbox.ts";
import { attentionItems, type AttentionItem } from "./selectors.ts";
import type { RunsState } from "./state.ts";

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
