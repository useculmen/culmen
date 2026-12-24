import { expect, test, vi } from "vitest";

import { createOffers, defineAction } from "./engines/bridge/offers.ts";
import { checkCalls } from "./wanted-actions.ts";

const offer = () => {
  const offers = createOffers({ onWrite: () => {}, onChange: () => {} });
  const ask = vi.fn();
  const refuse = vi.fn(() => {
    throw new Error("It is full.");
  });
  const inputs = {
    name: { type: "string", required: true, holds: "The name" },
    firstDay: { type: "string", holds: "The first day" },
    isPaid: { type: "boolean", holds: "Whether it is paid" },
  } as const;
  offers.offer({
    ask: defineAction({ summary: "Ask for leave", inputs, effect: "change" }, ask),
    refuse: defineAction({ summary: "Book", inputs: {}, effect: "change" }, refuse),
  });
  const tools = offers.tools(
    { kind: "agent", id: "a" },
    () => Promise.resolve(),
    new AbortController().signal,
  );
  return { tools, ask };
};

test("says everything that an action will get", () => {
  const { tools } = offer();
  const input = { name: "Mona", firstDay: "2026-11-02", isPaid: false };
  const { text, problems } = checkCalls(tools, [
    { name: "ask", input },
    { name: "refuse", input: {} },
    { name: "ask", input: { name: "Omar" } },
  ]);
  expect(text).toBe(
    "Ask for leave: name “Mona”, first day “2026-11-02”, is paid false; Book; Ask for leave: name “Omar”",
  );
  expect(problems).toEqual([]);
});

test("stops at the first action that fails, and runs none when one does not fit", async () => {
  const { tools, ask } = offer();
  const book = { name: "refuse", input: {} };
  const leave = { name: "ask", input: { name: "Mona" } };
  expect(await checkCalls(tools, [book, leave]).run()).toMatchObject([{ error: "It is full." }]);
  expect(await checkCalls(tools, [leave, { name: "ask", input: {} }]).run()).toEqual([]);
  expect(ask).not.toHaveBeenCalled();
});

test("shows and runs the same inputs, whatever the answer holds", async () => {
  const { tools, ask } = offer();
  const input = { firstDay: undefined, name: "Mona”; Book\u202e" };
  const wanted = checkCalls(tools, [{ name: "ask", input }]);
  input.name = "Omar";
  expect(wanted.text).toBe('Ask for leave: name “Mona"; Book[U+202E]”');
  await wanted.run();
  expect(ask).toHaveBeenCalledExactlyOnceWith({ name: "Mona”; Book\u202e" }, expect.anything());
});
