import type { ChatMessage, MessagePart } from "./message-parts.ts";

export type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface ResultSource {
  trust: "app" | "person" | "outside";
  name?: string;
}

const hasResult = ({ output, error, files }: ToolCallPart) =>
  output !== undefined || error !== undefined || (files?.length ?? 0) > 0;

export const outsideContent = (
  messages: readonly ChatMessage[],
  sourceOf: (call: ToolCallPart) => ResultSource | undefined,
): string[] => {
  const read = messages
    .slice(messages.findLastIndex(({ from }) => from === "user") + 1)
    .flatMap(({ parts }) => parts)
    .filter((part) => part.type === "tool-call")
    .filter(hasResult)
    .flatMap((call) => {
      const source = sourceOf(call);
      return source === undefined || source.trust === "outside" ? [source?.name ?? call.tool] : [];
    });
  return [...new Set(read)];
};
