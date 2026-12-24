import type { MessagePart } from "./message-parts.ts";
import type { ToolCallPart } from "./outside-content.ts";
import type { Source } from "./sources.ts";

export type ShownPart = Exclude<MessagePart, { type: "source" }>;

const isShown = (part: MessagePart): part is ShownPart => {
  if (part.type === "source") return false;
  if (part.type === "text") return part.text.trim() !== "";
  return part.type !== "reasoning" || part.streaming || part.text.trim() !== "";
};

export const shownParts = (parts: readonly MessagePart[]): readonly ShownPart[] =>
  parts.filter(isShown);

export interface ToolCallRun {
  type: "tool-calls";
  id: string;
  calls: readonly ToolCallPart[];
}

export type MessageSection = Exclude<ShownPart, ToolCallPart> | ToolCallRun;

export const groupToolCalls = (parts: readonly ShownPart[]): readonly MessageSection[] => {
  const sections: MessageSection[] = [];
  for (const part of parts) {
    const last = sections.at(-1);
    if (part.type !== "tool-call") sections.push(part);
    else if (last?.type === "tool-calls")
      sections[sections.length - 1] = { ...last, calls: [...last.calls, part] };
    else sections.push({ type: "tool-calls", id: part.id, calls: [part] });
  }
  return sections;
};

export const sourcesIn = (parts: readonly MessagePart[]): readonly Source[] => {
  const seen = new Set<string>();
  return parts.flatMap((part) => {
    if (part.type !== "source" || seen.has(part.url ?? part.id)) return [];
    seen.add(part.url ?? part.id);
    const { title, url, quote } = part;
    return [
      {
        title,
        ...(url === undefined ? {} : { url }),
        ...(quote === undefined ? {} : { quote }),
      },
    ];
  });
};

export const readableJson = (text: string): { code: string; language?: "json" } => {
  if (!/^\s*[[{]/.test(text)) return { code: text };
  try {
    return { code: JSON.stringify(JSON.parse(text), null, 2), language: "json" };
  } catch {
    return { code: text };
  }
};
