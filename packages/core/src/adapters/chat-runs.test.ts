import { expect, test, vi } from "vitest";
import {
  connectRunLog,
  createRunLog,
  openRequests,
  RunStoreError,
  type Actor,
  type RunLog,
} from "../engines/runs/index.ts";
import type { ChatMessage } from "../message-parts.ts";
import type { ToolCallStatus } from "../tool-call.ts";
import { fromAiSdkMessages } from "./ai-sdk.ts";
import { createChatRun, type ChatRunSnapshot } from "./chat-runs.ts";
import { createMemoryRunStore } from "./memory-run-store.ts";
import { fromTanStackMessages } from "./tanstack-ai.ts";

const ada: Actor = { kind: "person", id: "ada" };

const say = (text: string, streaming = true): ChatMessage => ({
  id: "a1",
  from: "assistant",
  parts: [{ type: "text", id: "t1", text, streaming }],
});

const pay = (status: ToolCallStatus): ChatMessage => ({
  id: "a2",
  from: "assistant",
  parts: [
    {
      type: "tool-call",
      id: "c1",
      tool: "pay",
      status,
      input: "{}",
      ...(status === "waiting" ? { approval: { id: "p1", message: "Pay 2 €" } } : {}),
    },
  ],
});

const setUp = (log: RunLog = createRunLog()) => {
  const respond = vi.fn();
  const stop = vi.fn();
  const { update, port } = createChatRun(log, {
    runId: "r",
    agentId: "clerk",
    title: "Pay the invoice",
    respond,
    stop,
  });
  return {
    log,
    respond,
    stop,
    port,
    run: () => log.state().runs.get("r")!,
    show: (status: ChatRunSnapshot["status"], ...messages: ChatMessage[]) =>
      update({ messages, status }),
    update,
  };
};

test("logs only what changed between two snapshots", () => {
  const { log, run, show } = setUp();
  show("ready", { id: "u1", from: "user", parts: [] });
  expect(run().status).toBe("idle");
  show("streaming", say("Pay"));
  const before = log.events().length;
  show("streaming", say("Pay"));
  expect(log.events()).toHaveLength(before);
  show("streaming", say("Paying"));
  expect(log.events().slice(before)).toMatchObject([{ change: { type: "delta", delta: "ing" } }]);
  show("ready", say("Paying", false));
  expect(run()).toMatchObject({
    agentId: "clerk",
    title: "Pay the invoice",
    status: "done",
    messages: [say("Paying", false)],
  });
});

test("asks for an approval once and sends the answer back", async () => {
  const { log, run, show, port, respond } = setUp();
  show("streaming", pay("preparing"));
  show("ready", pay("waiting"));
  show("ready", pay("waiting"));
  expect(run().status).toBe("waiting");
  expect(openRequests(log.state(), 0)).toMatchObject([
    { request: { kind: "approval", id: "p1", title: "Pay 2 €", toolCallId: "c1" } },
  ]);
  const answer = { kind: "approval", decision: "deny", note: "Too much" } as const;
  const command = { type: "answer", runId: "r", requestId: "p1", answer } as const;
  await expect(port.send(command)).rejects.toThrow("decide()");
  log.decide(ada, {
    runId: "r",
    type: "request.closed",
    requestId: "p1",
    how: "answered",
    answer,
  });
  await port.send(command);
  expect(respond).toHaveBeenCalledExactlyOnceWith({
    id: "p1",
    approved: false,
    reason: "Too much",
  });
  show("submitted", pay("denied"));
  expect(run().status).toBe("running");
});

test("keeps running from the answer until the approved tool is done", () => {
  const { log, show } = setUp();
  show("ready", pay("waiting"));
  show("ready", pay("running"));
  show("submitted", pay("running"));
  show("streaming", pay("done"));
  show("ready", pay("done"));
  expect(
    log.events().flatMap((event) => (event.type === "run.status" ? [event.status] : [])),
  ).toEqual(["waiting", "running", "done"]);
});

test("leaves an approval behind when the person sends another prompt", () => {
  const { run, show } = setUp();
  const prompt: ChatMessage = { id: "u2", from: "user", parts: [] };
  const answer = { ...say("Paid by hand", false), id: "a3" };
  show("ready", pay("waiting"));
  show("submitted", pay("waiting"), prompt);
  expect(run()).toMatchObject({
    status: "running",
    requests: [{ closed: { how: "withdrawn" } }],
  });
  show("ready", pay("waiting"), prompt, answer);
  expect(run().status).toBe("done");
});

test("withdraws a request that was answered somewhere else", () => {
  const { run, show } = setUp();
  show("ready", pay("waiting"));
  show("streaming", pay("running"));
  expect(run().requests).toMatchObject([{ closed: { how: "withdrawn" } }]);
});

test("cancels a run that is busy or waits for a person, and starts it again", async () => {
  const { run, show, port, stop } = setUp();
  show("ready", pay("waiting"));
  await port.send({ type: "cancel", runId: "r" });
  expect(stop).toHaveBeenCalledOnce();
  expect(run()).toMatchObject({
    status: "canceled",
    requests: [{ closed: { how: "withdrawn" } }],
    messages: [{ parts: [{ id: "c1", status: "canceled" }] }],
  });
  show("streaming", say("Pay"));
  expect(run().status).toBe("running");
  await port.send({ type: "cancel", runId: "r" });
  show("streaming", say("Paying"));
  expect(run().status).toBe("running");
  show("error", say("Paying", false));
  expect(run().status).toBe("canceled");
});

test("does not count a stop that failed", async () => {
  const { run, show, port, stop } = setUp();
  show("streaming", say("Pay"));
  stop.mockRejectedValueOnce(new Error("Offline"));
  await expect(port.send({ type: "cancel", runId: "r" })).rejects.toThrow("Offline");
  show("ready", say("Paid", false));
  expect(run().status).toBe("done");
});

test.each(["comment", "message"])("goes on after the store refuses a %s", async (refused) => {
  const store = createMemoryRunStore();
  let isStrict = false;
  const log = connectRunLog(
    {
      ...store,
      append: async (events) => {
        if (isStrict && events.some(({ type }) => type === refused))
          throw new RunStoreError("refused", "Not allowed");
        return store.append(events);
      },
    },
    { onError: () => undefined },
  );
  const { run, show } = setUp(log);
  const stored = () => vi.waitFor(() => expect(log.unsent()).toEqual([]));
  show("streaming", say("one "));
  await stored();
  isStrict = true;
  log.decide(ada, {
    id: "c1",
    runId: "r",
    type: "comment",
    anchor: { type: "message", messageId: "a1" },
    body: "Why?",
  });
  show("streaming", say("one two "));
  await stored();
  isStrict = false;
  show("streaming", say("one two three "));
  show("ready", say("one two three four", false));
  await stored();
  expect(run().messages).toEqual([say("one two three four", false)]);
  await log.close();
});

test("keeps the reason of a failure", () => {
  const { run, update } = setUp();
  update({ messages: [say("Pay", false)], status: "error", error: new Error("Overloaded") });
  expect(run()).toMatchObject({ status: "failed", reason: "Overloaded" });
});

const prompt = (id: string): ChatMessage => ({ id, from: "user", parts: [] });

const callStatus = (log: RunLog) =>
  log
    .state()
    .runs.get("r")!
    .messages.flatMap(({ parts }) =>
      parts.flatMap((part) => (part.type === "tool-call" ? [part.status] : [])),
    );

const tanStack = (state: string, result?: string): ChatMessage[] =>
  fromTanStackMessages([
    {
      id: "a1",
      role: "assistant",
      parts: [
        { type: "tool-call", id: "c1", name: "pay", arguments: "{}", state },
        ...(result === undefined
          ? []
          : [{ type: "tool-result", toolCallId: "c1", state: "complete", content: result }]),
      ],
    },
  ]);

const aiSdk =
  (state: string) =>
  (...more: { id: string; role: string; parts: [] }[]) =>
    fromAiSdkMessages([
      { id: "a1", role: "assistant", parts: [{ type: "tool-pay", toolCallId: "c1", state }] },
      ...more,
    ]);

test.each([
  ["a TanStack call", () => [...tanStack("input-complete"), prompt("u2")]],
  ["an AI SDK call", () => aiSdk("input-available")({ id: "u2", role: "user", parts: [] })],
  [
    "an AI SDK call cut in its input",
    () => aiSdk("input-streaming")({ id: "u2", role: "user", parts: [] }),
  ],
])("keeps %s canceled after the next prompt", async (_, given) => {
  const { log, run, show, port } = setUp();
  const messages = given();
  show("streaming", { ...pay("running"), id: "a1" });
  await port.send({ type: "cancel", runId: "r" });
  show("ready", ...messages.slice(0, 1));
  expect(callStatus(log)).toEqual(["canceled"]);
  expect(run().status).toBe("canceled");
  show("submitted", ...messages);
  show("streaming", ...messages, { ...say("Paid"), id: "a3" });
  expect(callStatus(log)).toEqual(["canceled"]);
  show("ready", ...messages, { ...say("Paid", false), id: "a3" });
  expect(callStatus(log)).toEqual(["canceled"]);
  expect(run().status).toBe("done");
});

test("lets a real result replace a canceled call", async () => {
  const { log, show, port } = setUp();
  show("streaming", ...tanStack("input-complete"));
  await port.send({ type: "cancel", runId: "r" });
  show("ready", ...tanStack("input-complete"));
  expect(callStatus(log)).toEqual(["canceled"]);
  show("submitted", ...tanStack("input-complete", "Paid"), prompt("u2"));
  expect(callStatus(log)).toEqual(["done"]);
});

test("does not call a call that failed in an earlier turn canceled", async () => {
  const { log, show, port } = setUp();
  const messages = aiSdk("input-available")({ id: "u2", role: "user", parts: [] });
  show("submitted", ...messages);
  expect(callStatus(log)).toEqual(["failed"]);
  await port.send({ type: "cancel", runId: "r" });
  show("ready", ...messages);
  expect(callStatus(log)).toEqual(["failed"]);
});

test("stays canceled when the same chat is loaded again", async () => {
  const { log, show, port } = setUp();
  show("streaming", pay("waiting"));
  await port.send({ type: "cancel", runId: "r" });
  show("ready", pay("waiting"));
  const again = setUp(createRunLog({ events: log.events() }));
  again.show("ready", pay("waiting"));
  expect(again.run().status).toBe("canceled");
  expect(openRequests(again.log.state(), 0)).toEqual([]);
});
