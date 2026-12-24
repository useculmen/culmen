import {
  blockedIcon,
  errorIcon,
  loadingIcon,
  pendingIcon,
  stopIcon,
  successIcon,
  type IconDrawing,
} from "@culmen/icons";
import { toolCallMessages as messages } from "./messages/tool-call.ts";

export const toolCallStatuses = [
  "preparing",
  "waiting",
  "running",
  "done",
  "failed",
  "denied",
  "canceled",
] as const;

export type ToolCallStatus = (typeof toolCallStatuses)[number];

export const toolCallTransitions = {
  preparing: ["waiting", "running", "failed", "canceled"],
  waiting: ["running", "denied", "canceled"],
  running: ["done", "failed", "canceled"],
  done: [],
  failed: [],
  denied: [],
  canceled: [],
} as const satisfies Record<ToolCallStatus, readonly ToolCallStatus[]>;

export type ToolCallNextStatus<S extends ToolCallStatus> = (typeof toolCallTransitions)[S][number];

export const toolCallLabels: Record<ToolCallStatus, string> = {
  preparing: messages["toolCall.preparing"],
  waiting: messages["toolCall.waiting"],
  running: messages["toolCall.running"],
  done: messages["toolCall.done"],
  failed: messages["toolCall.failed"],
  denied: messages["toolCall.denied"],
  canceled: messages["toolCall.canceled"],
};

export const toolCallIcons = {
  preparing: loadingIcon,
  waiting: pendingIcon,
  running: loadingIcon,
  done: successIcon,
  failed: errorIcon,
  denied: blockedIcon,
  canceled: stopIcon,
} as const satisfies Record<ToolCallStatus, IconDrawing>;

export const isToolCallSettled = (status: ToolCallStatus): boolean =>
  toolCallTransitions[status].length === 0;

export function advanceToolCall<S extends ToolCallStatus>(
  from: S,
  to: ToolCallNextStatus<S>,
): ToolCallNextStatus<S>;
export function advanceToolCall(from: ToolCallStatus, to: ToolCallStatus): ToolCallStatus {
  const allowed: readonly ToolCallStatus[] = toolCallTransitions[from];
  if (!allowed.includes(to))
    throw new Error(
      `A tool call cannot move from "${from}" to "${to}". From "${from}" it can move to: ${allowed.join(", ") || "nothing, it is settled"}.`,
    );
  return to;
}
