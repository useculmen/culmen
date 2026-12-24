import { expect, test } from "vitest";
import { captionLines } from "./captions.ts";
import type { ChatMessage } from "./message-parts.ts";

const say = (id: string, from: ChatMessage["from"], text: string): ChatMessage => ({
  id,
  from,
  parts: [{ type: "text", id, text, streaming: false }],
});

test("takes the newest messages that have text, in order", () => {
  const messages = [
    say("1", "user", "First"),
    say("2", "assistant", "Second"),
    say("3", "user", "Third"),
    say("4", "assistant", " "),
  ];
  expect(captionLines(messages).map(({ id }) => id)).toEqual(["2", "3"]);
});
