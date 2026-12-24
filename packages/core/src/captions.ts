import type { ChatMessage } from "./message-parts.ts";

export interface CaptionLine {
  id: string;
  from: ChatMessage["from"];
  author?: string;
  text: string;
}

export function captionLines(messages: readonly ChatMessage[], count = 2): CaptionLine[] {
  const lines: CaptionLine[] = [];
  for (let at = messages.length - 1; at >= 0 && lines.length < count; at -= 1) {
    const { id, from, author, parts } = messages[at]!;
    const text = parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join(" ");
    if (text.trim()) lines.unshift({ id, from, ...(author ? { author } : {}), text });
  }
  return lines;
}
