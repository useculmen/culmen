import { expect, test } from "vitest";
import type { ChatMessage, MessagePart } from "../message-parts.ts";
import { joinReplay } from "./join-replay.ts";

let made = 0;

const message = (from: "user" | "assistant", text: string, ...calls: string[]): ChatMessage => {
  made += 1;
  const id = `m${made}`;
  return {
    id,
    from,
    parts: [
      { type: "text", id, text, streaming: false },
      ...calls.map((call): MessagePart => ({
        type: "tool-call",
        id: call,
        tool: "find",
        input: "{}",
        status: "done",
      })),
    ],
  };
};

const outline = (messages: readonly ChatMessage[]) =>
  messages.map(({ parts }) =>
    parts.map((part) => ("text" in part ? part.text : part.id)).join(" "),
  );

const without = (from: number, to: number, all: readonly ChatMessage[]) =>
  all.flatMap(({ from: who, parts }, index) => {
    if (index >= from && index < to) return [];
    const [first, ...calls] = parts;
    return [message(who, first && "text" in first ? first.text : "", ...calls.map(({ id }) => id))];
  });

test("does not take two messages with equal words and other tool calls for one", () => {
  const known = [message("assistant", "Done", "a"), message("assistant", "Done", "c")];
  const replayed = ["a", "b", "c"].map((call) => message("assistant", "Done", call));
  expect(outline(joinReplay(known, replayed))).toEqual(["Done a", "Done b", "Done c"]);
});

test("adds the tool calls that a break cut from a message", () => {
  const known = [message("user", "Go"), message("assistant", "I look")];
  const replayed = [message("user", "Go"), message("assistant", "I look", "a")];
  expect(outline(joinReplay(known, replayed))).toEqual(["Go", "I look a"]);
});

test("shows each tool call once, whatever a break missed", () => {
  let seed = 7;
  const random = (below: number) => {
    seed = (seed * 48_271) % 2_147_483_647;
    return seed % below;
  };
  for (let round = 0; round < 2000; round += 1) {
    const all = Array.from({ length: 2 + random(7) }, (_, index) =>
      message(
        random(3) === 0 ? "user" : "assistant",
        ["Ok", "Done", "Next"][random(3)]!,
        ...(random(2) === 0 ? [`${round}/${index}`] : []),
      ),
    );
    const from = random(all.length);
    const known = without(from, from + 1 + random(3), all);
    const calls = joinReplay(known, all).flatMap(({ parts }) =>
      parts.flatMap(({ type, id }) => (type === "tool-call" ? [id] : [])),
    );
    const expected = all.flatMap(({ parts }) => parts.slice(1).map(({ id }) => id));
    expect(calls).toEqual(expected);
  }
});

const callWith = (status: "canceled" | "running" | "done"): ChatMessage => ({
  id: "a",
  from: "assistant",
  parts: [{ type: "tool-call", id: "c", tool: "find", input: "{}", status }],
});

test("keeps a canceled call unless the replay has its result", () => {
  const joined = (status: "running" | "done") =>
    joinReplay([callWith("canceled")], [callWith(status)]);
  expect(joined("running")).toEqual([callWith("canceled")]);
  expect(joined("done")).toEqual([callWith("done")]);
});
