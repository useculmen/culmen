import type { Source } from "./sources.ts";
import type { ToolCallStatus } from "./tool-call.ts";

export interface MessageFile {
  id: string;
  kind: "image" | "audio" | "video" | "document";
  url?: string;
  mediaType?: string;
  name?: string;
  width?: number;
  height?: number;
}

export type MessagePart =
  | { type: "text"; id: string; text: string; streaming: boolean }
  | { type: "reasoning"; id: string; text: string; streaming: boolean }
  | ({ type: "file" } & MessageFile)
  | ({ type: "source"; id: string } & Omit<Source, "id">)
  | {
      type: "tool-call";
      id: string;
      tool: string;
      status: ToolCallStatus;
      input: string;
      output?: string;
      files?: readonly MessageFile[];
      error?: string;
      approval?: { id: string; message?: string };
    };

export interface ChatMessage {
  id: string;
  from: "assistant" | "user";
  author?: string;
  parts: MessagePart[];
}
