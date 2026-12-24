import type { Attachment, ChatMessage, MessageFile, MessagePart } from "@culmen/core";
import type { MessageRating } from "@culmen/solid/message-actions";

export interface PromptFile extends Attachment {
  url?: string;
}

export interface Prompt {
  text: string;
  files: PromptFile[];
  models: string[];
  useWeb: boolean;
}

export interface WaitingPrompt extends Prompt {
  id: string;
}

export interface Answer {
  id: string;
  model: string;
  parts: MessagePart[];
  status: "running" | "done" | "stopped" | "failed";
  rating: MessageRating;
}

export interface Version {
  prompt: string;
  files: PromptFile[];
  useWeb: boolean;
  answers: Answer[];
  used: string | null;
  next: Turn | null;
}

export interface Turn {
  id: string;
  versions: Version[];
  shown: number;
}

export interface Chat {
  id: string;
  title: string;
  pinned: boolean;
  first: Turn | null;
  queue: WaitingPrompt[];
}

export const shownVersion = (turn: Turn): Version => turn.versions[turn.shown]!;

export const turnsOf = (chat: Chat): Turn[] => {
  const turns: Turn[] = [];
  for (let turn = chat.first; turn; turn = shownVersion(turn).next) turns.push(turn);
  return turns;
};

const everyTurn = (turn: Turn | null): Turn[] =>
  turn ? [turn, ...turn.versions.flatMap(({ next }) => everyTurn(next))] : [];

export const everyAnswer = (chat: Chat): Answer[] =>
  everyTurn(chat.first).flatMap(({ versions }) => versions.flatMap(({ answers }) => answers));

export const isRunning = (chat: Chat) =>
  everyAnswer(chat).some(({ status }) => status === "running");

export const textOf = (parts: readonly MessagePart[]) =>
  parts.map((part) => (part.type === "text" ? part.text : "")).join("");

export const usedAnswer = ({ answers, used }: Version) =>
  answers.find(({ id }) => id === used) ?? answers[0];

const kindOf = (type: string): MessageFile["kind"] => {
  const [kind] = type.split("/");
  return kind === "image" || kind === "audio" || kind === "video" ? kind : "document";
};

const filePart = ({ id, name, type, url }: PromptFile): MessagePart => ({
  type: "file",
  id,
  name,
  kind: kindOf(type),
  mediaType: type,
  ...(url && { url }),
});

export const messagesUntil = (chat: Chat, last: Turn): ChatMessage[] => {
  const turns = turnsOf(chat);
  return turns.slice(0, turns.findIndex(({ id }) => id === last.id) + 1).flatMap((turn) => {
    const version = shownVersion(turn);
    const answer = turn.id === last.id ? undefined : usedAnswer(version);
    const prompt: ChatMessage = {
      id: turn.id,
      from: "user",
      parts: [
        ...version.files.map(filePart),
        { type: "text", id: "text", text: version.prompt, streaming: false },
      ],
    };
    return answer ? [prompt, { id: answer.id, from: "assistant", parts: answer.parts }] : [prompt];
  });
};
