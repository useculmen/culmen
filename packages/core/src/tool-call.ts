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
  "input-streaming": "Preparing",
  "awaiting-approval": "Needs approval",
  running: "Running",
  succeeded: "Done",
  failed: "Failed",
  denied: "Denied",
};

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
