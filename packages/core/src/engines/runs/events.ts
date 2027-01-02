import type { Reference } from "../../reference.ts";
import type { QuestionAnswer, QuestionOption, RunStatus } from "../../agent-progress.ts";
import type { FormField, FormValues } from "../../request-form.ts";
import type { ActionEffect } from "../../contract.ts";
import type { ChatMessage, MessagePart } from "../../message-parts.ts";
import type { PlanStep } from "../../plan.ts";

export type { RunStatus };

export interface Actor {
  kind: "person" | "agent" | "app";
  id: string;
  name?: string;
}

export type MessageChange =
  | { type: "messages"; messages: readonly ChatMessage[] }
  | { type: "message"; message: ChatMessage }
  | { type: "removed"; messageId: string }
  | { type: "part"; messageId: string; part: MessagePart }
  | { type: "delta"; messageId: string; partId: string; delta: string; done?: boolean };

export interface RunPlanStep extends PlanStep {
  id: string;
}

export interface TextChange {
  oldText?: string;
  newText: string;
}

export interface ArtifactRef {
  id: string;
  version: number;
  kind: string;
  title: string;
  uri?: string;
  change?: TextChange;
}

export type Anchor =
  | { type: "plan"; version: number }
  | { type: "plan-step"; version: number; stepId: string }
  | { type: "message"; messageId: string; partId?: string }
  | { type: "artifact"; artifactId: string; version: number; start?: number; end?: number }
  | { type: "reference"; reference: Reference };

export type ApprovalDecision = "approve" | "deny" | "revise";

export type RequestSource = Readonly<Record<string, unknown>>;

export interface ApprovalOption {
  id: string;
  label: string;
  decision: ApprovalDecision;
  lasting?: boolean;
}

export interface ApprovalRequest {
  kind: "approval";
  id: string;
  title: string;
  description?: string;
  effect: ActionEffect;
  toolCallId?: string;
  about?: Anchor;
  options?: readonly ApprovalOption[];
  source?: RequestSource;
}

export interface QuestionRequest {
  kind: "question";
  id: string;
  title: string;
  options: readonly QuestionOption[];
  multiple?: boolean;
  other?: boolean;
  toolCallId?: string;
  source?: RequestSource;
}

export interface FormRequest {
  kind: "form";
  id: string;
  title: string;
  fields: readonly FormField[];
  toolCallId?: string;
  source?: RequestSource;
}

export type RunRequest = ApprovalRequest | QuestionRequest | FormRequest;

export type Answer =
  | { kind: "approval"; decision: ApprovalDecision; optionId?: string; note?: string }
  | ({ kind: "question" } & QuestionAnswer)
  | { kind: "form"; values?: FormValues };

export interface Cost {
  amount: number;
  currency: string;
}

export interface ContextWindow {
  used: number;
  size: number;
}

type Change =
  | { type: "run.started"; parentId?: string; agentId: string; title: string }
  | { type: "run.titled"; title: string }
  | { type: "run.status"; status: RunStatus; reason?: string }
  | { type: "message"; change: MessageChange }
  | { type: "plan"; version: number; steps: readonly RunPlanStep[] }
  | { type: "artifact"; artifact: ArtifactRef }
  | { type: "request"; request: RunRequest; expiresAt?: number }
  | { type: "request.closed"; requestId: string; how: "expired" | "withdrawn" }
  | { type: "request.delivered"; requestId: string }
  | { type: "request.undelivered"; requestId: string }
  | {
      type: "usage";
      tokens?: number;
      cost?: Cost;
      totalCost?: Cost;
      context?: ContextWindow;
    };

type Answered = { type: "request.closed"; requestId: string; how: "answered"; answer: Answer };

type OtherDecision =
  | { type: "comment"; anchor: Anchor; body: string }
  | { type: "comment.resolved"; commentId: string }
  | { type: "comment.reopened"; commentId: string }
  | { type: "control.taken" }
  | { type: "control.returned"; note?: string };

type Decision = Answered | OtherDecision;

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

export type DecidedEvent = (Omit<Reported, "id"> & Answered) | (Reported & OtherDecision);

export type RunEvent = Logged & (Change | (Decision & { by: Actor }));

export type RunCommand = { runId: string } & (
  | { type: "pause" | "resume" | "cancel" | "take-over" }
  | { type: "give-back"; note?: string }
  | { type: "answer"; requestId: string; answer: Answer }
  | { type: "comment"; commentId: string; anchor: Anchor; body: string }
);

export interface RunPort {
  supports: readonly RunCommand["type"][];
  send: (command: RunCommand) => Promise<void>;
}
