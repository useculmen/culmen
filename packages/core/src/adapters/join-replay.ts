import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { isToolCallSettled } from "../tool-call.ts";

const joinInOrder = <T>(
  known: readonly T[],
  replayed: readonly T[],
  isSame: (before: T, after: T, isLast: boolean) => boolean,
  join: (before: T, after: T) => T,
): readonly T[] | undefined => {
  const joined = [...known];
  let next = 0;
  let tail = 0;
  for (const [position, after] of replayed.entries()) {
    const index = known.findIndex(
      (before, at) => at >= next && isSame(before, after, at === known.length - 1),
    );
    if (index === -1) continue;
    joined[index] = join(known[index]!, after);
    next = index + 1;
    tail = position + 1;
  }
  return next === 0 ? undefined : [...joined, ...replayed.slice(tail)];
};

const isSamePart = (before: MessagePart, after: MessagePart, isLast: boolean) => {
  if (before.type !== after.type) return false;
  if (before.id === after.id) return true;
  if (before.type === "tool-call" || after.type === "tool-call" || before.text === "") return false;
  return isLast ? after.text.startsWith(before.text) : after.text === before.text;
};

const joinPart = (before: MessagePart, after: MessagePart): MessagePart => {
  if (before.type === "tool-call" && after.type === "tool-call")
    return isToolCallSettled(before.status)
      ? before
      : { ...after, ...(before.approval ? { approval: before.approval } : {}) };
  return "text" in before && "text" in after && before.text.length > after.text.length
    ? before
    : after;
};

const isSameMessage = (before: ChatMessage, after: ChatMessage, isLast: boolean) =>
  before.from === after.from &&
  (before.id === after.id ||
    before.parts.some((part, index) =>
      after.parts.some((other) =>
        isSamePart(
          part,
          other,
          isLast && before.from === "assistant" && index === before.parts.length - 1,
        ),
      ),
    ));

const joinMessage = (before: ChatMessage, after: ChatMessage): ChatMessage => ({
  ...before,
  parts: [...(joinInOrder(before.parts, after.parts, isSamePart, joinPart) ?? after.parts)],
});

export const joinReplay = (
  known: readonly ChatMessage[],
  replayed: readonly ChatMessage[],
): readonly ChatMessage[] =>
  joinInOrder(known, replayed, isSameMessage, joinMessage) ??
  (replayed.length > known.length ? replayed : known);
