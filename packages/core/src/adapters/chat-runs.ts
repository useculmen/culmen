import { messageChanges, type RunChange } from "../engines/runs/changes.ts";
import {
  isRunEnded,
  type ApprovalRequest,
  type RunLog,
  type RunPort,
  type RunStatus,
} from "../engines/runs/index.ts";
import { keepEqual } from "../keep-equal.ts";
import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { keepCanceled } from "../message-fold.ts";
import { isToolCallSettled } from "../tool-call.ts";

type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface ChatRunAnswer {
  id: string;
  approved: boolean;
  reason?: string;
}

export interface ChatRunSnapshot {
  messages: readonly ChatMessage[];
  status: "submitted" | "streaming" | "ready" | "error";
  error?: { readonly message: string } | undefined;
}

export interface ChatRunOptions {
  runId: string;
  agentId: string;
  title: string;
  respond: (answer: ChatRunAnswer) => unknown;
  stop?: () => unknown;
  describe?: (call: ToolCallPart) => Partial<Omit<ApprovalRequest, "kind" | "id" | "source">>;
}

export interface ChatRun {
  update: (snapshot: ChatRunSnapshot) => void;
  port: RunPort;
}

const isBusyIn = ({ status }: ChatRunSnapshot) => status === "submitted" || status === "streaming";

export const createChatRun = (
  log: RunLog,
  { runId, agentId, title, respond, stop, describe }: ChatRunOptions,
): ChatRun => {
  const run = () => log.state().runs.get(runId);
  const writer = Math.random().toString(36).slice(2);
  let count = 0;
  let last: ChatRunSnapshot | undefined;
  let isStopped = false;

  const report = (changes: readonly RunChange[]) => {
    for (const change of changes)
      log.report({ id: `chat/${writer}/${(count += 1)}`, runId, ...change });
  };

  const start = () => report([{ type: "run.started", agentId, title: run()?.title ?? title }]);

  const enter = (status: RunStatus, reason?: string) => {
    const known = run();
    if (known?.status === status && known.reason === reason) return;
    if (!known || (isRunEnded(known.status) && !isRunEnded(status))) start();
    if (run()?.status !== status || run()?.reason !== reason)
      report([{ type: "run.status", status, ...(reason === undefined ? {} : { reason }) }]);
  };

  const update = (snapshot: ChatRunSnapshot) => {
    const { messages, status, error } = snapshot;
    const isBusy = isBusyIn(snapshot);
    if (isBusy && !(last && isBusyIn(last))) isStopped = false;
    last = snapshot;
    if (!run()) start();
    const { messages: logged, status: known } = run()!;
    const kept = keepEqual(logged, keepCanceled(messages, logged));
    const calls = kept
      .slice(messages.findLastIndex(({ from }) => from === "user") + 1)
      .flatMap(({ parts }) => parts.filter((part) => part.type === "tool-call"));
    const waiting = calls.filter((call) => call.status === "waiting");
    const next: RunStatus =
      !isBusy && (isStopped || (known === "canceled" && kept === logged))
        ? "canceled"
        : status === "error"
          ? "failed"
          : waiting.length > 0
            ? "waiting"
            : isBusy || calls.some((call) => !isToolCallSettled(call.status))
              ? "running"
              : messages.at(-1)?.from === "assistant"
                ? "done"
                : "idle";
    if (!isRunEnded(next)) enter(next);
    const shown =
      next === "canceled" ? keepEqual(logged, keepCanceled(messages, logged, true)) : kept;
    report(messageChanges(logged, shown));
    const asked = new Set(waiting.flatMap(({ approval }) => approval?.id ?? []));
    for (const { request, closed } of run()?.requests ?? [])
      if (!closed && !asked.has(request.id))
        report([{ type: "request.closed", requestId: request.id, how: "withdrawn" }]);
    if (next === "waiting")
      for (const call of waiting) {
        const { approval, id: toolCallId, tool } = call;
        if (!approval || run()?.requests.some(({ request }) => request.id === approval.id))
          continue;
        report([
          {
            type: "request",
            request: {
              kind: "approval",
              id: approval.id,
              title: approval.message ?? tool,
              effect: "consequential",
              toolCallId,
              ...describe?.(call),
            },
          },
        ]);
      }
    if (isRunEnded(next)) enter(next, next === "failed" ? error?.message : undefined);
  };

  return {
    update,
    port: {
      supports: stop ? ["answer", "cancel"] : ["answer"],
      send: async (command) => {
        if (command.type === "cancel" && stop) {
          const status = run()?.status;
          isStopped = status !== undefined && !isRunEnded(status);
          try {
            await stop();
          } catch (failure) {
            isStopped = false;
            throw failure;
          }
          if (last) update(last);
          return;
        }
        if (command.type !== "answer") throw new Error(`A chat cannot ${command.type} a run.`);
        const closed = run()?.requests.find(
          ({ request }) => request.id === command.requestId,
        )?.closed;
        const answer = closed?.how === "answered" ? closed.answer : undefined;
        if (answer?.kind !== "approval")
          throw new Error("Record the answer with decide() before you send it.");
        await respond({
          id: command.requestId,
          approved: answer.decision === "approve",
          ...(answer.note ? { reason: answer.note } : {}),
        });
      },
    },
  };
};
