import {
  blockedIcon,
  errorIcon,
  loadingIcon,
  pendingIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import { toolCallMessages as messages } from "./messages/tool-call.ts";

export const toolCallStates = [
  "input-streaming",
  "awaiting-approval",
  "running",
  "succeeded",
  "failed",
  "denied",
] as const;

export type ToolCallState = (typeof toolCallStates)[number];

export const toolCallTransitions = {
  "input-streaming": ["awaiting-approval", "running", "failed"],
  "awaiting-approval": ["running", "denied"],
  running: ["succeeded", "failed"],
  succeeded: [],
  failed: [],
  denied: [],
} as const satisfies Record<ToolCallState, readonly ToolCallState[]>;

export type ToolCallNextState<S extends ToolCallState> = (typeof toolCallTransitions)[S][number];

export const toolCallLabels: Record<ToolCallState, string> = {
  "input-streaming": messages["toolCall.input-streaming"],
  "awaiting-approval": messages["toolCall.awaiting-approval"],
  running: messages["toolCall.running"],
  succeeded: messages["toolCall.succeeded"],
  failed: messages["toolCall.failed"],
  denied: messages["toolCall.denied"],
};

export const toolCallIcons = {
  "input-streaming": loadingIcon,
  "awaiting-approval": pendingIcon,
  running: loadingIcon,
  succeeded: successIcon,
  failed: errorIcon,
  denied: blockedIcon,
} as const satisfies Record<ToolCallState, IconDrawing>;

export const isToolCallSettled = (state: ToolCallState): boolean =>
  toolCallTransitions[state].length === 0;

export function advanceToolCall<S extends ToolCallState>(
  from: S,
  to: ToolCallNextState<S>,
): ToolCallNextState<S>;
export function advanceToolCall(from: ToolCallState, to: ToolCallState): ToolCallState {
  const allowed: readonly ToolCallState[] = toolCallTransitions[from];
  if (!allowed.includes(to))
    throw new Error(
      `A tool call cannot move from "${from}" to "${to}". From "${from}" it can move to: ${allowed.join(", ") || "nothing, it is settled"}.`,
    );
  return to;
}
