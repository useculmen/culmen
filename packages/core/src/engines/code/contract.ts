import type { CodeTokenKind } from "../../highlight.ts";

export interface CodeCompletion {
  label: string;
  insert?: string;
  description?: string;
}

export type CodeCompletions = readonly (string | CodeCompletion)[];

export interface CodeCompletionRequest {
  text: string;
  cursor: number;
  word: string;
}

export type CodeCompletionSource = (
  request: CodeCompletionRequest,
  options: { signal: AbortSignal },
) => CodeCompletions | Promise<CodeCompletions>;

export type CodeProblemLevel = "error" | "warning";

export interface CodeProblem {
  line: number;
  column?: number;
  length?: number;
  message: string;
  level?: CodeProblemLevel;
}

export interface CodePart {
  text: string;
  kind: CodeTokenKind | null;
  problem: CodeProblemLevel | null;
}

export interface CodeLine {
  id: number;
  text: string;
  parts: readonly CodePart[];
  problem: CodeProblemLevel | null;
}
