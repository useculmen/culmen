import type { ToolCallStatus } from "./tool-call.ts";

export type MessagePart =
  | { type: "text"; id: string; text: string; streaming: boolean }
  | { type: "reasoning"; id: string; text: string; streaming: boolean }
  | {
      type: "tool-call";
      id: string;
      tool: string;
      status: ToolCallStatus;
      input: string;
      output?: string;
      error?: string;
      approval?: { id: string; message?: string };
    };

export interface ChatMessage {
  id: string;
  from: "assistant" | "user";
  author?: string;
  parts: MessagePart[];
}
