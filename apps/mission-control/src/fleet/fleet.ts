import {
  createRunLog,
  type Actor,
  type Answer,
  type RunCommand,
  type RunLog,
  type RunState,
} from "@culmen/core/engines/runs";
import type { NewPlanComment } from "@culmen/solid/plan-review";
import { createStoreSignal } from "@culmen/solid/store-signal";
import { createContext, createSignal, onCleanup } from "solid-js";
import type { Connection } from "./sample-agents.ts";

export type Connect = (log: RunLog) => Connection;

const me: Actor = { kind: "person", id: "me", name: "You" };

const replaces = (command: RunCommand, other: RunCommand) =>
  command.runId === other.runId &&
  (command.type === "answer"
    ? other.type === "answer" && command.requestId === other.requestId
    : other.type !== "answer");

export const createFleet = (connect: Connect) => {
  const log = createRunLog();
  const connection = connect(log);
  const state = createStoreSignal(log.subscribe, log.state);
  const [unsent, setUnsent] = createSignal<readonly RunCommand[]>([]);
  onCleanup(connection.stop);

  const send = async (command: RunCommand) => {
    setUnsent((commands) => commands.filter((other) => !replaces(command, other)));
    try {
      await connection.send(command);
    } catch {
      setUnsent((commands) => [...commands, command]);
    }
  };

  return {
    log,
    state,
    supports: (type: RunCommand["type"]) => connection.supports.includes(type),
    unsent: (runId: string) => unsent().filter((command) => command.runId === runId),
    send: (command: RunCommand) => void send(command),
    find: (runId: string | null): RunState | undefined => state().runs.get(runId ?? ""),
    answer: (runId: string, requestId: string, answer: Answer) => {
      const how = "answered" as const;
      const isTaken = log.decide(me, { type: "request.closed", runId, requestId, how, answer });
      if (isTaken) void send({ type: "answer", runId, requestId, answer });
      return isTaken !== undefined;
    },
    comment: (runId: string, { body, version, stepId }: NewPlanComment) =>
      log.decide(me, {
        type: "comment",
        id: crypto.randomUUID(),
        runId,
        body,
        anchor: stepId ? { type: "plan-step", version, stepId } : { type: "plan", version },
      }),
    settle: (runId: string, commentId: string, type: "comment.resolved" | "comment.reopened") =>
      log.decide(me, { type, id: crypto.randomUUID(), runId, commentId }),
  };
};

export type Fleet = ReturnType<typeof createFleet>;

export const FleetContext = createContext<Fleet>();
