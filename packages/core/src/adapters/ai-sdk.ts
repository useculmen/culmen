import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { contentBlockFile } from "../message-files.ts";
import type { ToolCallStatus } from "../tool-call.ts";

type SourcePart = Extract<MessagePart, { type: "source" }>;
type ToolCallPart = Extract<MessagePart, { type: "tool-call" }>;

export interface AiSdkCitation {
  readonly source: {
    readonly id: string;
    readonly title?: string | undefined;
    readonly url?: string;
  };
  readonly citedText?: string | undefined;
}

export interface AiSdkPart {
  readonly type: string;
  readonly id?: string | undefined;
  readonly text?: string;
  readonly state?: string | undefined;
  readonly citations?: readonly AiSdkCitation[] | undefined;
  readonly toolCallId?: string;
  readonly toolName?: string;
  readonly input?: unknown;
  readonly rawInput?: unknown;
  readonly output?: unknown;
  readonly errorText?: string | undefined;
  readonly preliminary?: boolean | undefined;
  readonly approval?:
    | {
        readonly id: string;
        readonly approved?: boolean | undefined;
        readonly requestReason?: string | undefined;
        readonly isAutomatic?: boolean | undefined;
      }
    | undefined;
  readonly sourceId?: string;
  readonly url?: string;
  readonly title?: string | undefined;
  readonly mediaType?: string;
  readonly filename?: string | undefined;
  readonly parts?: readonly AiSdkPart[];
}

export interface AiSdkMessage {
  readonly id: string;
  readonly role: string;
  readonly parts: readonly unknown[];
}

const written = (value: unknown) =>
  value === undefined ? "" : typeof value === "string" ? value : JSON.stringify(value);

interface Progress {
  readonly isLive: boolean;
  readonly isPast: boolean;
}

const callStatus = (
  { state, approval, preliminary }: AiSdkPart,
  { isLive, isPast }: Progress,
): ToolCallStatus => {
  if (state === "output-denied" || approval?.approved === false) return "denied";
  switch (state) {
    case "input-streaming":
      return isLive ? "preparing" : "failed";
    case "approval-requested":
      return approval?.isAutomatic ? "running" : "waiting";
    case "output-available":
      return preliminary ? (isLive ? "running" : "failed") : "done";
    case "output-error":
      return "failed";
    case "input-available":
      return isPast ? "failed" : "running";
    default:
      return "running";
  }
};

const toolCall = (part: AiSdkPart, progress: Progress): ToolCallPart => {
  const { approval, toolCallId = "", toolName } = part;
  const status = callStatus(part, progress);
  return {
    type: "tool-call",
    id: toolCallId,
    tool: toolName ?? part.type.slice("tool-".length),
    status,
    input: written(part.input ?? part.rawInput),
    ...(part.output === undefined ? {} : { output: written(part.output) }),
    ...(part.state === "output-error" ? { error: part.errorText ?? "" } : {}),
    ...(status === "waiting" && approval
      ? {
          approval: {
            id: approval.id,
            ...(approval.requestReason === undefined ? {} : { message: approval.requestReason }),
          },
        }
      : {}),
  };
};

const sourcePart = (
  id: string,
  {
    title,
    url,
    quote,
  }: { title?: string | undefined; url?: string | undefined; quote?: string | undefined },
): SourcePart => ({
  type: "source",
  id,
  title: title ?? url ?? "",
  ...(url === undefined ? {} : { url }),
  ...(quote === undefined ? {} : { quote }),
});

const partsOf = (
  part: AiSdkPart,
  id: string,
  progress: Progress,
  quotes: ReadonlyMap<string, string>,
): MessagePart[] => {
  switch (part.type) {
    case "text":
    case "reasoning":
      return part.text || part.state === "streaming"
        ? [
            {
              type: part.type,
              id,
              text: part.text ?? "",
              streaming: progress.isLive && part.state === "streaming",
            },
          ]
        : [];
    case "file":
    case "reasoning-file": {
      const { mediaType: mimeType, url: uri, filename: name } = part;
      const file = contentBlockFile({ type: "resource_link", mimeType, uri, name }, id);
      return file ? [{ type: "file", ...file }] : [];
    }
    case "source-url":
    case "source-document": {
      const sourceId = part.sourceId ?? id;
      return [
        sourcePart(sourceId, {
          title: part.title,
          url: part.url,
          quote: quotes.get(sourceId),
        }),
      ];
    }
    default:
      return part.type === "dynamic-tool" || part.type.startsWith("tool-")
        ? [toolCall(part, progress)]
        : [];
  }
};

const fromMessage = ({ id, role, parts }: AiSdkMessage, progress: Progress): ChatMessage[] => {
  const from = role === "user" ? "user" : "assistant";
  const given = parts as readonly AiSdkPart[];
  const citations = given.flatMap((part) => part.citations ?? []);
  const quotes = new Map(
    citations.flatMap(({ source, citedText }) =>
      citedText === undefined ? [] : [[source.id, citedText] as const],
    ),
  );
  const listed = new Set(given.flatMap(({ sourceId }) => sourceId ?? []));
  const drawn = new Set<string>();
  const shown: ChatMessage[] = [{ id, from, parts: [] }];
  for (const [index, part] of given.entries()) {
    const partId = `${id}:${index}`;
    if (part.type === "steering-message") {
      const steered = { id: part.id ?? partId, role: "user", parts: part.parts ?? [] };
      shown.push(...fromMessage(steered, { isLive: false, isPast: false }), {
        id: partId,
        from,
        parts: [],
      });
      continue;
    }
    const last = shown.at(-1)!;
    if (part.sourceId === undefined || !drawn.has(part.sourceId))
      last.parts.push(...partsOf(part, partId, progress, quotes));
    if (part.sourceId !== undefined) drawn.add(part.sourceId);
    for (const { source } of part.citations ?? []) {
      if (listed.has(source.id)) continue;
      listed.add(source.id);
      last.parts.push(sourcePart(source.id, { ...source, quote: quotes.get(source.id) }));
    }
  }
  return shown.filter((message) => message.id === id || message.parts.length > 0);
};

export const fromAiSdkMessages = (
  messages: readonly AiSdkMessage[],
  streaming = false,
): ChatMessage[] => {
  const prompt = messages.findLastIndex(({ role }) => role === "user");
  return messages.flatMap((message, index) =>
    message.role === "user" || message.role === "assistant"
      ? fromMessage(message, {
          isLive: streaming && index === messages.length - 1,
          isPast: index < prompt,
        })
      : [],
  );
};
