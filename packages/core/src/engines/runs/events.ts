import type { AgentStatusState, QuestionAnswer, QuestionOption } from "../../agent-progress.ts";
import type { ActionEffect } from "../../contract.ts";
import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type { PlanStep } from "../../plan.ts";

export type RunStatus = AgentStatusState | "canceled";

export interface Actor {
  kind: "person" | "agent" | "app";
  id: string;
  name?: string;
}

export type MessageChange =
  | { type: "message"; message: ChatMessage }
  | { type: "part"; messageId: string; part: MessagePart }
  | { type: "delta"; messageId: string; partId: string; delta: string; done?: boolean };

export interface RunPlanStep extends PlanStep {
  id: string;
}

export interface ArtifactRef {
  id: string;
  version: number;
  kind: string;
  title: string;
  uri?: string;
}

export interface ApprovalRequest {
  kind: "approval";
  id: string;
  title: string;
  detail?: string;
  effect: ActionEffect;
  toolCallId?: string;
}

export interface QuestionRequest {
  kind: "question";
  id: string;
  title: string;
  options: readonly QuestionOption[];
  multiple?: boolean;
}

export type RunRequest = ApprovalRequest | QuestionRequest;

export type Answer =
  | { kind: "approval"; decision: "approve" | "deny" | "revise"; note?: string }
  | ({ kind: "question" } & QuestionAnswer);

export type Anchor =
  | { type: "plan-step"; version: number; stepId: string }
  | { type: "message"; messageId: string; partId?: string }
  | { type: "artifact"; artifactId: string; version: number; start?: number; end?: number };

type Change =
  | { type: "run.started"; parentId?: string; agentId: string; title: string }
  | { type: "run.state"; state: RunStatus; reason?: string }
  | { type: "message"; change: MessageChange }
  | { type: "plan"; version: number; steps: readonly RunPlanStep[] }
  | { type: "artifact"; artifact: ArtifactRef }
  | { type: "request"; request: RunRequest; expiresAt?: number }
  | { type: "request.closed"; requestId: string; how: "expired" | "withdrawn" }
  | { type: "usage"; tokens: number; cost?: number };

type Decision =
  | { type: "request.closed"; requestId: string; how: "answered"; answer: Answer }
  | { type: "comment"; anchor: Anchor; body: string };

interface Reported {
  id: string;
  runId: string;
  at?: number;
}

interface Logged {
  id: string;
  runId: string;
  at: number;
  seq: number;
}

export type ReportedEvent = Reported & Change;

export type DecidedEvent = Reported & Decision;

export type RunEvent = Logged & (Change | (Decision & { by: Actor }));

export type RunCommand = { runId: string } & (
  | { type: "pause" | "resume" | "cancel" | "take-over" }
  | { type: "answer"; requestId: string; answer: Answer }
);

export interface RunPort {
  supports: readonly RunCommand["type"][];
  send: (command: RunCommand) => Promise<void>;
}
