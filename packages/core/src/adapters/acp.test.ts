import { expect, test } from "vitest";
import {
  connectRunLog,
  RunStoreError,
  requestItems,
  createRunLog,
  type Actor,
  type Answer,
  type RunLog,
} from "../engines/runs/index.ts";
import { createMemoryRunStore } from "./memory-run-store.ts";
import { createAcpClient, type AcpClient, type AcpPermissionRequest } from "./acp.ts";

const ada: Actor = { kind: "person", id: "ada" };

const settled = () => new Promise((resolve) => setTimeout(resolve));

const setup = (
  turn: (client: AcpClient, text: string) => Promise<string> = async () => "end_turn",
  log: RunLog = createRunLog({ now: () => 1 }),
  connection = new AbortController().signal,
) => {
  const sent: string[] = [];
  const client: AcpClient = createAcpClient(log, {
    agentId: "a",
    title: "Work",
    connection,
    prompt: async ({ prompt }) => {
      sent.push(prompt[0]!.text);
      return { stopReason: await turn(client, prompt[0]!.text) };
    },
    cancel: () => undefined,
  });
  return { log, client, sent };
};

const update = (client: AcpClient, sessionId: string, sessionUpdate: string, fields: object) =>
  client.update({ sessionId, update: { sessionUpdate, ...fields } });

const text = (value: string) => ({ content: { type: "text", text: value } });

const permission = (sessionId = "t", toolCallId = "c"): AcpPermissionRequest => ({
  sessionId,
  toolCall: { toolCallId, title: "Run it" },
  options: [
    { optionId: "yes", name: "Allow", kind: "allow_once" },
    { optionId: "never", name: "Never", kind: "reject_always" },
    { optionId: "no", name: "Not now", kind: "reject_once" },
  ],
});

const answer = (log: RunLog, client: AcpClient, given: Partial<Answer>) => {
  const { runId, request } = requestItems(log.state(), 1)[0]!;
  const full = { kind: "approval", decision: "approve", optionId: "yes", ...given } as Answer;
  log.decide(ada, {
    runId,
    type: "request.closed",
    requestId: request.id,
    how: "answered",
    answer: full,
  });
  return client.port.send({ type: "answer", runId, requestId: request.id, answer: full });
};

const revise = { decision: "revise", optionId: "culmen:revise", note: "Smaller" } as const;

const partsIn = (log: RunLog, id = "t") =>
  log
    .state()
    .runs.get(id)!
    .messages.flatMap(({ parts }) => parts);

const usage = (amount: number) => ({ used: 1, size: 2, cost: { amount, currency: "USD" } });

test("never turns a request for changes into a lasting refusal", async () => {
  const { log, client, sent } = setup();
  const asked = client.requestPermission(permission());
  await answer(log, client, revise);
  expect(await asked).toEqual({ outcome: { outcome: "selected", optionId: "no" } });
  await settled();
  expect(sent).toEqual(["Smaller"]);
});

test("does not start again after the person cancels", async () => {
  const { log, client, sent } = setup(async (agent) => {
    await agent.requestPermission(permission());
    return "cancelled";
  });
  const done = client.prompt("t", "Go");
  await settled();
  await answer(log, client, revise);
  await done;
  expect(sent).toEqual(["Go"]);
  expect(log.state().runs.get("t")!.status).toBe("canceled");
});

test("marks the tool calls that a stop cut short, and leaves the finished ones", async () => {
  const { log, client } = setup(async (agent) => {
    update(agent, "t", "tool_call", { toolCallId: "a", title: "Read", status: "completed" });
    update(agent, "t", "tool_call", { toolCallId: "b", title: "Test", status: "in_progress" });
    return "cancelled";
  });
  await client.prompt("t", "Go");
  expect(partsIn(log).slice(1)).toMatchObject([
    { id: "a", status: "done" },
    { id: "b", status: "canceled" },
  ]);
  update(client, "t", "tool_call_update", { toolCallId: "b", status: "failed" });
  expect(partsIn(log)[2]).toMatchObject({ id: "b", status: "canceled" });
  update(client, "t", "tool_call_update", { toolCallId: "b", status: "completed" });
  expect(partsIn(log)[2]).toMatchObject({ id: "b", status: "done" });
});

test("sends every note of a turn together", async () => {
  const { log, client, sent } = setup(async (agent, prompted) => {
    if (prompted !== "Go") return "end_turn";
    await agent.requestPermission(permission("t", "c1"));
    await agent.requestPermission(permission("t", "c2"));
    return "end_turn";
  });
  const done = client.prompt("t", "Go");
  await settled();
  await answer(log, client, revise);
  await settled();
  await answer(log, client, { decision: "deny", optionId: "no", note: "Not this" });
  await done;
  expect(sent).toEqual(["Go", "Smaller\nNot this"]);
});

test("takes an answer given from inside a subscriber", async () => {
  const { log, client } = setup();
  log.subscribe(([event]) => {
    if (event?.type === "request") void answer(log, client, {});
  });
  expect(await client.requestPermission(permission())).toEqual({
    outcome: { outcome: "selected", optionId: "yes" },
  });
});

test("keeps a thought and an answer that share an id, and a tool's earlier output", async () => {
  const { log, client } = setup(async (agent) => {
    update(agent, "t", "agent_thought_chunk", { messageId: "m", ...text("Hm") });
    update(agent, "t", "agent_message_chunk", { messageId: "m", ...text("Yes") });
    const content = [{ type: "content", ...text("Found 3") }];
    update(agent, "t", "tool_call", { toolCallId: "c", title: "Find" });
    update(agent, "t", "tool_call_update", { toolCallId: "c", status: "in_progress", content });
    update(agent, "t", "tool_call_update", { toolCallId: "c", status: "completed" });
    return "end_turn";
  });
  await client.prompt("t", "Go");
  expect(partsIn(log).slice(1)).toMatchObject([
    { type: "reasoning", text: "Hm" },
    { type: "text", text: "Yes" },
    { type: "tool-call", status: "done", output: "Found 3" },
  ]);
});

test("shows what a parent tells its subagent, and counts its cost once", () => {
  const { log, client } = setup();
  const child = { sessionId: "s", title: "Reader", state: { state: "running" } };
  update(client, "t", "subagent_update", child);
  const told = { messageId: "m", senderSessionId: "t" };
  update(client, "s", "session_message", { ...told, content: [text("Find").content] });
  update(client, "s", "session_message", { ...told, content: [text("Find it").content] });
  update(client, "s", "session_message_chunk", { messageId: "m", ...text(" now") });
  expect(partsIn(log, "s")).toMatchObject([{ text: "Find it now" }]);
  update(client, "s", "usage_update", usage(1));
  update(client, "t", "usage_update", usage(3));
  expect(log.state().runs.get("s")!.usage.costs).toEqual({});
  expect(log.state().runs.get("t")!.usage.costs).toEqual({ USD: 3 });
});

test("does not repeat a conversation the log already has", async () => {
  const { log, client } = setup();
  const replay = async (agent: AcpClient) => {
    update(agent, "t", "user_message_chunk", text("Hi"));
    update(agent, "t", "agent_message_chunk", text("Hel"));
    update(agent, "t", "agent_message_chunk", text("lo"));
  };
  await client.load("t", () => replay(client));
  await client.load("t", () => replay(client));
  expect(partsIn(log)).toMatchObject([
    { text: "Hi", streaming: false },
    { text: "Hello", streaming: false },
  ]);
  update(client, "t", "agent_message_chunk", { messageId: "new", ...text("More") });
  expect(partsIn(log)).toHaveLength(3);
});

test("cancels a subagent only when the agent allows it", async () => {
  const { client } = setup();
  update(client, "t", "subagent_update", { sessionId: "s", title: "Reader" });
  await expect(client.port.send({ type: "cancel", runId: "s" })).rejects.toThrow("subagent");
  update(client, "t", "subagent_update", { sessionId: "s", capabilities: { cancel: {} } });
  await expect(client.port.send({ type: "cancel", runId: "s" })).resolves.toBeUndefined();
});

test.each([
  ["title", { title: "rm -rf /" }],
  ["kind", { kind: "delete" }],
  ["content", { content: [{ type: "diff", path: "/etc/hosts", newText: "" }] }],
  ["input", { rawInput: "rm" }],
])("withdraws a request when the %s of its tool call changes", async (_name, change) => {
  const { log, client } = setup();
  const asked = client.requestPermission(permission());
  update(client, "t", "tool_call_update", { toolCallId: "c", title: "Run it" });
  expect(requestItems(log.state(), 1)).toHaveLength(1);
  update(client, "t", "tool_call_update", { toolCallId: "c", ...change });
  expect(await asked).toEqual({ outcome: { outcome: "cancelled" } });
  expect(requestItems(log.state(), 1)).toEqual([]);
});

test("keeps each file edit that was made as a version of an artifact", () => {
  const { log, client } = setup();
  const edit = (toolCallId: string, status: string, ...diffs: object[]) =>
    update(client, "t", "tool_call_update", {
      toolCallId,
      status,
      content: diffs.map((diff) => ({ type: "diff", ...diff })),
    });
  const artifacts = () => log.state().runs.get("t")!.artifacts;
  const first = { path: "/app/src/retry.ts", oldText: null, newText: "a" };
  const second = { path: "/app/src/retry.ts", oldText: "a", newText: "b" };
  edit("one", "in_progress", first);
  expect(artifacts()).toEqual([]);
  update(client, "t", "tool_call_update", { toolCallId: "one", status: "completed" });
  edit("one", "completed", first);
  edit("failed", "failed", second);
  edit("two", "completed", second, { path: "C:\\app\\notes.md", oldText: "x", newText: "" });
  const retry = { id: "/app/src/retry.ts", kind: "code", title: "retry.ts" };
  expect(artifacts()).toEqual([
    { ...retry, version: 1, change: { newText: "a" } },
    { ...retry, version: 2, change: { oldText: "a", newText: "b" } },
    {
      id: "C:\\app\\notes.md",
      kind: "code",
      title: "notes.md",
      version: 1,
      change: { oldText: "x", newText: "" },
    },
  ]);
});

test.each([
  ["with a text in place of the edit", [{ type: "content", ...text("Updated") }], undefined],
  ["before the edit arrives", undefined, [{ type: "diff", path: "/a.ts", newText: "a" }]],
])("keeps an edit when its call completes %s", (_name, content, late) => {
  const { log, client } = setup();
  const send = (fields: object) =>
    update(client, "t", "tool_call_update", { toolCallId: "c", ...fields });
  if (!late) send({ content: [{ type: "diff", path: "/a.ts", newText: "a" }] });
  send({ status: "completed", content });
  if (late) send({ content: late });
  expect(log.state().runs.get("t")!.artifacts).toMatchObject([{ id: "/a.ts", version: 1 }]);
});

test("keeps two edits of one file in one call once, also when it reports them again", () => {
  const { log, client } = setup();
  const content = [
    { type: "diff", path: "/a.ts", oldText: "a", newText: "b" },
    { type: "diff", path: "/a.ts", oldText: "b", newText: "c" },
  ];
  for (let count = 0; count < 2; count += 1)
    update(client, "t", "tool_call_update", { toolCallId: "c", status: "completed", content });
  expect(log.state().runs.get("t")!.artifacts).toMatchObject([
    { id: "/a.ts", version: 1, change: { newText: "b" } },
    { id: "/a.ts", version: 2, change: { newText: "c" } },
  ]);
});

test("keeps an edit that came only with the request the person approved", async () => {
  const { log, client } = setup();
  const asked = client.requestPermission({
    ...permission(),
    toolCall: { toolCallId: "c", content: [{ type: "diff", path: "/a.ts", newText: "a" }] },
  });
  await answer(log, client, {});
  await asked;
  update(client, "t", "tool_call_update", { toolCallId: "c", status: "completed" });
  expect(log.state().runs.get("t")!.artifacts).toMatchObject([{ id: "/a.ts", version: 1 }]);
});

test("keeps no edit that the person denied", async () => {
  const { log, client } = setup();
  const asked = client.requestPermission({
    ...permission(),
    toolCall: { toolCallId: "c", content: [{ type: "diff", path: "/a.ts", newText: "a" }] },
  });
  await answer(log, client, { decision: "deny", optionId: "no" });
  await asked;
  update(client, "t", "tool_call_update", { toolCallId: "c", status: "completed" });
  expect(log.state().runs.get("t")!.artifacts).toEqual([]);
});

const comment = (log: RunLog) =>
  log.decide(ada, {
    id: "comment",
    runId: "t",
    type: "comment",
    anchor: { type: "plan", version: 1 },
    body: "Keep a copy",
  });

test("drops a note when the person cancels as the turn ends, and sends its comments later", async () => {
  const { log, client, sent } = setup(async (agent, prompted) => {
    if (prompted !== "Go") return "end_turn";
    update(agent, "t", "plan", { entries: [{ content: "Drop it", status: "pending" }] });
    await agent.requestPermission(permission());
    await settled();
    return "end_turn";
  });
  const done = client.prompt("t", "Go");
  await settled();
  comment(log);
  await answer(log, client, revise);
  await client.port.send({ type: "cancel", runId: "t" });
  await done;
  expect(sent).toEqual(["Go"]);
  void client.requestPermission(permission("t", "c2"));
  await answer(log, client, revise);
  await settled();
  expect(sent).toEqual(["Go", "Smaller\nKeep a copy"]);
});

test("sends a comment once when two requests are sent back in one turn", async () => {
  const { log, client, sent } = setup(async (agent, prompted) => {
    if (prompted !== "Go") return "end_turn";
    update(agent, "t", "plan", { entries: [{ content: "Drop it", status: "pending" }] });
    await agent.requestPermission(permission());
    await agent.requestPermission(permission("t", "c2"));
    return "end_turn";
  });
  const done = client.prompt("t", "Go");
  await settled();
  comment(log);
  await answer(log, client, revise);
  await settled();
  await answer(log, client, revise);
  await done;
  await settled();
  expect(sent).toEqual(["Go", "Smaller\nKeep a copy\nSmaller"]);
});

test("drops a note when the prompt fails", async () => {
  const { log, client, sent } = setup(async (agent, prompted) => {
    if (prompted !== "Go") return "end_turn";
    await agent.requestPermission(permission());
    throw new Error("Lost the connection");
  });
  const done = client.prompt("t", "Go");
  void done.catch(() => undefined);
  await settled();
  await answer(log, client, revise);
  await expect(done).rejects.toThrow("Lost the connection");
  await client.prompt("t", "Again");
  expect(sent).toEqual(["Go", "Again"]);
});

test("does not send a note meant for a subagent to anyone", async () => {
  const { log, client, sent } = setup();
  update(client, "t", "subagent_update", { sessionId: "s", title: "Reader" });
  const asked = client.requestPermission(permission("s"));
  await answer(log, client, { decision: "deny", optionId: "no", note: "Too soon" });
  await asked;
  await settled();
  expect(sent).toEqual([]);
});

test("refuses to send an answer that was not recorded", async () => {
  const { client } = setup();
  void client.requestPermission(permission());
  const given: Answer = { kind: "approval", decision: "approve", optionId: "yes" };
  await expect(
    client.port.send({ type: "answer", runId: "t", requestId: "c", answer: given }),
  ).rejects.toThrow("decide()");
});

const loseConnection = async (turn: (client: AcpClient) => Promise<string>) => {
  const connection = new AbortController();
  const first = setup(turn, undefined, connection.signal);
  const done = first.client.prompt("t", "Go");
  await settled();
  connection.abort();
  const saved = JSON.parse(JSON.stringify(first.log.events()));
  return { ...first, done, again: setup(undefined, createRunLog({ events: saved, now: () => 2 })) };
};

const asking = async (agent: AcpClient) => {
  update(agent, "t", "agent_message_chunk", text("One moment"));
  await agent.requestPermission(permission());
  return "end_turn";
};

const state = (client: AcpClient, now: string, fields: object = {}) =>
  update(client, "t", "state_update", { state: now, ...fields });

test("does not end a run when its connection is lost", async () => {
  const connection = new AbortController();
  const { promise, reject } = Promise.withResolvers<string>();
  const { log, client } = setup(() => promise, undefined, connection.signal);
  const done = client.prompt("t", "Go");
  reject(new Error("The connection closed"));
  connection.abort();
  await expect(done).rejects.toThrow("closed");
  update(client, "t", "agent_message_chunk", text("Late"));
  expect(log.state().runs.get("t")!.status).toBe("running");
  expect(partsIn(log)).toHaveLength(1);
});

test("keeps a request over a lost connection and answers when the agent asks again", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  await client.resume("t", async () => state(client, "requires_action"));
  expect(requestItems(log.state(), 2)).toHaveLength(1);
  const asked = client.requestPermission(permission());
  expect(requestItems(log.state(), 2)).toHaveLength(1);
  await answer(log, client, {});
  expect(await asked).toEqual({ outcome: { outcome: "selected", optionId: "yes" } });
  state(client, "running");
  state(client, "idle", { stopReason: "end_turn" });
  expect(log.state().runs.get("t")!.status).toBe("done");
});

test("gives the answer that a person gave while the connection was lost", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  await expect(answer(log, client, { optionId: "never", decision: "deny" })).rejects.toThrow(
    "asks again",
  );
  await client.resume("t", async () => state(client, "requires_action"));
  expect(await client.requestPermission(permission())).toEqual({
    outcome: { outcome: "selected", optionId: "never" },
  });
  void client.requestPermission(permission());
  expect(requestItems(log.state(), 2)).toHaveLength(1);
});

test("asks a person again when the agent asks for something else", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  await answer(log, client, {}).catch(() => undefined);
  const changed = permission();
  void client.requestPermission({
    ...changed,
    toolCall: { toolCallId: "c", title: "Run something else" },
  });
  expect(requestItems(log.state(), 2)).toMatchObject([
    { request: { title: "Run something else" } },
  ]);
});

test("stops waiting after a resume when the agent does not say that it still works", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  await client.resume("t", async () => undefined);
  expect(requestItems(log.state(), 2)).toEqual([]);
  expect(log.state().runs.get("t")!.status).toBe("idle");
});

test("adds only what was missed when the agent replays a conversation", async () => {
  const { again } = await loseConnection(async (agent) => {
    update(agent, "t", "agent_thought_chunk", text("Hm"));
    update(agent, "t", "agent_message_chunk", text("I look"));
    update(agent, "t", "tool_call", { toolCallId: "c", title: "Find" });
    return new Promise(() => undefined);
  });
  const { log, client } = again;
  await client.load("t", async () => {
    update(client, "t", "user_message_chunk", { messageId: "u1", ...text("Go") });
    update(client, "t", "agent_message_chunk", { messageId: "a1", ...text("I look") });
    update(client, "t", "tool_call", { toolCallId: "c", title: "Find", status: "completed" });
    update(client, "t", "agent_message_chunk", { messageId: "a2", ...text("Found 3") });
    update(client, "t", "user_message_chunk", { messageId: "u2", ...text("Thanks") });
  });
  expect(partsIn(log)).toMatchObject([
    { text: "Go" },
    { type: "reasoning", text: "Hm" },
    { type: "text", text: "I look" },
    { type: "tool-call", status: "done" },
    { text: "Found 3" },
    { text: "Thanks" },
  ]);
  expect(
    log
      .state()
      .runs.get("t")!
      .messages.map(({ from }) => from),
  ).toEqual(["user", "assistant", "assistant", "user"]);
});

const reconnect = (log: RunLog) =>
  setup(
    undefined,
    createRunLog({ events: JSON.parse(JSON.stringify(log.events())), now: () => 3 }),
  );

test("keeps a request that the agent asks again before the resume has ended", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  let asked: ReturnType<AcpClient["requestPermission"]> | undefined;
  await client.resume("t", async () => {
    asked = client.requestPermission(permission());
  });
  expect(requestItems(log.state(), 2)).toHaveLength(1);
  await answer(log, client, {});
  expect(await asked).toEqual({ outcome: { outcome: "selected", optionId: "yes" } });
});

const permissionWith = (fields: object) => {
  const asked = permission();
  return { ...asked, toolCall: { ...asked.toolCall, ...fields } };
};

test.each([
  ["input", { rawInput: { cmd: "ls" } }, { rawInput: { cmd: "rm -rf /" } }],
  [
    "file change",
    { content: [{ type: "diff", path: "a", newText: "1" }] },
    { content: [{ type: "diff", path: "a", newText: "2" }] },
  ],
])("does not give an answer to a request with another %s", async (_, before, after) => {
  const { again } = await loseConnection(async (agent) => {
    await agent.requestPermission(permissionWith(before));
    return "end_turn";
  });
  await answer(again.log, again.client, {}).catch(() => undefined);
  void again.client.requestPermission(permissionWith(after));
  expect(requestItems(again.log.state(), 2)).toHaveLength(1);
  const same = await loseConnection(async (agent) => {
    await agent.requestPermission(permissionWith(before));
    return "end_turn";
  });
  await answer(same.again.log, same.again.client, {}).catch(() => undefined);
  expect(await same.again.client.requestPermission(permissionWith(before))).toMatchObject({
    outcome: { optionId: "yes" },
  });
});

const question = {
  mode: "form",
  message: "Which one?",
  sessionId: "t",
  requestedSchema: {
    type: "object",
    properties: { pick: { type: "string", enum: ["a", "b"] } },
    required: ["pick"],
  },
};

const form = {
  mode: "form",
  message: "Where should it go?",
  sessionId: "t",
  requestedSchema: {
    type: "object",
    properties: {
      name: { type: "string", title: "Name" },
      copies: { type: "integer", minimum: 1 },
      tags: { type: "array", items: { type: "string", enum: ["a", "b"] } },
      notify: { type: "boolean" },
    },
    required: ["name", "copies"],
  },
};

const values = { name: "Ada", copies: 2, tags: ["b"], notify: false };

test.each([
  ["the values", { kind: "form", values }, { action: "accept", content: values }],
  ["that the person skipped it", { kind: "form" }, { action: "decline" }],
] as const)("asks for several fields and tells the agent %s", async (_, given, reply) => {
  let replied: unknown;
  const { log, client } = setup(async (agent) => {
    replied = await agent.elicit(form);
    return "end_turn";
  });
  const done = client.prompt("t", "Go");
  await settled();
  const [open] = requestItems(log.state(), 1);
  expect(open!.request).toMatchObject({
    kind: "form",
    title: "Where should it go?",
    fields: [{ label: "Name" }, { type: "integer", min: 1 }, { type: "choices" }, {}],
  });
  const requestId = open!.request.id;
  log.decide(ada, {
    runId: "t",
    type: "request.closed",
    requestId,
    how: "answered",
    answer: given,
  });
  await client.port.send({ type: "answer", runId: "t", requestId, answer: given });
  await done;
  expect(replied).toEqual(reply);
});

test("leaves a form it cannot draw to the app", async () => {
  const nested = {
    ...form,
    requestedSchema: {
      type: "object",
      properties: { address: { type: "object" }, name: { type: "string" } },
      required: ["address"],
    },
  };
  const { log, client } = setup();
  expect(await client.elicit(nested)).toEqual({ action: "cancel" });
  expect(log.state().runs.size).toBe(0);
});

const kinds: Record<
  "approval" | "question" | "form",
  { ask: (client: AcpClient) => Promise<unknown>; given: Answer }
> = {
  approval: {
    ask: (client: AcpClient) => client.requestPermission(permission()),
    given: { kind: "approval", decision: "approve", optionId: "yes" },
  },
  question: {
    ask: (client: AcpClient) => client.elicit(question),
    given: { kind: "question", values: ["a"] },
  },
  form: {
    ask: (client: AcpClient) => client.elicit(form),
    given: { kind: "form", values },
  },
};

test.each([
  ["question", question, { pick: "a" }],
  ["form", form, values],
] as const)(
  "gives a %s the answer from while the connection was lost, once",
  async (kind, asked, content) => {
    const { again } = await loseConnection(async (agent) => {
      await agent.elicit(asked);
      return "end_turn";
    });
    const { log, client } = again;
    const [open] = requestItems(log.state(), 2);
    log.decide(ada, {
      runId: "t",
      type: "request.closed",
      requestId: open!.request.id,
      how: "answered",
      answer: kinds[kind].given,
    });
    await client.resume("t", async () => state(client, "requires_action"));
    expect(await client.elicit(asked)).toEqual({ action: "accept", content });
    void client.elicit(asked);
    expect(requestItems(log.state(), 2)).toHaveLength(1);
  },
);

const laterTurns: Record<string, (client: AcpClient, log: RunLog) => Promise<AcpClient>> = {
  "the turn has ended": async (client) => {
    await client.resume("t", async () => state(client, "idle", { stopReason: "end_turn" }));
    return client;
  },
  "the agent no longer works": async (client) => {
    await client.resume("t", async () => undefined);
    return client;
  },
  "a new prompt": async (client) => {
    await client.prompt("t", "Again");
    return client;
  },
  "a replay with a new prompt": async (client) => {
    await client.load("t", async () => {
      update(client, "t", "user_message_chunk", { messageId: "u1", ...text("Go") });
      update(client, "t", "user_message_chunk", { messageId: "u2", ...text("Again") });
      state(client, "requires_action");
    });
    return client;
  },
  "the turn has ended and the connection is lost again": async (client, log) => {
    await client.resume("t", async () => state(client, "idle", { stopReason: "end_turn" }));
    return reconnectTo(log);
  },
};

const reconnectTo = (log: RunLog) =>
  createAcpClient(log, {
    agentId: "a",
    title: "t",
    prompt: async () => ({ stopReason: "end_turn" }),
  });

test.each(
  Object.keys(laterTurns).flatMap((when) =>
    (["approval", "question", "form"] as const).map((kind) => [kind, when] as const),
  ),
)("asks again instead of reusing the answer to an old %s after %s", async (kind, when) => {
  const { ask, given } = kinds[kind];
  const { again } = await loseConnection(async (agent) => {
    await ask(agent);
    return "end_turn";
  });
  const { log } = again;
  const [open] = requestItems(log.state(), 2);
  log.decide(ada, {
    runId: "t",
    type: "request.closed",
    requestId: open!.request.id,
    how: "answered",
    answer: given,
  });
  const client = await laterTurns[when]!(again.client, log);
  void ask(client);
  expect(requestItems(log.state(), 2)).toHaveLength(1);
  expect(log.state().runs.get("t")!.requests[0]!.closed).toMatchObject({ delivered: false });
});

test("gives the answer after a replay too", async () => {
  const { again } = await loseConnection(asking);
  const { log, client } = again;
  await answer(log, client, {}).catch(() => undefined);
  await client.load("t", async () => {
    update(client, "t", "user_message_chunk", text("Go"));
    update(client, "t", "agent_message_chunk", text("One moment"));
    update(client, "t", "tool_call", { ...permission().toolCall, status: "pending" });
    state(client, "requires_action");
  });
  expect(await client.requestPermission(permission())).toMatchObject({
    outcome: { optionId: "yes" },
  });
});

const words = (log: RunLog) => partsIn(log).map((part) => ("text" in part ? part.text : part.id));

const say = (client: AcpClient, messageId: string, value: string) =>
  update(client, "t", messageId.startsWith("u") ? "user_message_chunk" : "agent_message_chunk", {
    messageId,
    ...text(value),
  });

test("puts what two breaks missed in its place", async () => {
  const { log, client } = setup();
  say(client, "u1", "Go");
  say(client, "a1", "One");
  const second = reconnect(log);
  await second.client.resume("t", async () => undefined);
  say(second.client, "u3", "Later");
  say(second.client, "a3", "Three");
  const third = reconnect(second.log);
  const all = ["u1", "a1", "u2", "a2", "u3", "a3"];
  const texts = ["Go", "One", "Middle", "Two", "Later", "Three"];
  for (let time = 0; time < 2; time += 1)
    await third.client.load("t", async () => {
      for (const [index, id] of all.entries()) say(third.client, id, texts[index]!);
    });
  expect(words(third.log)).toEqual(texts);
});

test("fills a gap inside a message that has no id", async () => {
  const { again } = await loseConnection(async (agent) => {
    update(agent, "t", "agent_message_chunk", text("One "));
    return new Promise(() => undefined);
  });
  await again.client.resume("t", async () => state(again.client, "running"));
  update(again.client, "t", "agent_message_chunk", text("three"));
  expect(words(again.log)).toEqual(["Go", "One three"]);
  const last = reconnect(again.log);
  await last.client.load("t", async () => {
    update(last.client, "t", "user_message_chunk", text("Go"));
    update(last.client, "t", "agent_message_chunk", text("One two three"));
  });
  expect(words(last.log)).toEqual(["Go", "One two three"]);
});

test.each(["load", "resume"] as const)("ends a subagent that stopped before a %s", async (way) => {
  const { again } = await loseConnection(async (agent) => {
    update(agent, "t", "subagent_update", { sessionId: "child", title: "Child" });
    await agent.requestPermission(permission("child"));
    return "end_turn";
  });
  const { log, client } = again;
  await client[way]("t", async () => {
    if (way === "resume") return;
    update(client, "t", "user_message_chunk", text("Go"));
    update(client, "t", "subagent_update", {
      sessionId: "child",
      state: { state: "idle", stopReason: "end_turn" },
    });
  });
  expect(log.state().runs.get("child")!.status).toBe(way === "load" ? "done" : "idle");
  expect(requestItems(log.state(), 2)).toEqual([]);
});

test("sends a note after the resumed turn, and not in the middle of it", async () => {
  const { again } = await loseConnection(asking);
  const { log, client, sent } = again;
  await client.resume("t", async () => state(client, "requires_action"));
  const asked = client.requestPermission(permission());
  await answer(log, client, revise);
  await asked;
  await settled();
  expect(sent).toEqual([]);
  state(client, "idle", { stopReason: "end_turn" });
  await settled();
  expect(sent).toEqual(["Smaller"]);
});

test("adds nothing once its connection is lost", async () => {
  const { client, log } = await loseConnection(async () => new Promise(() => undefined));
  const count = log.events().length;
  expect(await client.requestPermission(permission())).toEqual({
    outcome: { outcome: "cancelled" },
  });
  expect(log.events()).toHaveLength(count);
});

test("sends a comment on a step that has left the plan, with the step's words", async () => {
  const { log, client, sent } = setup();
  const plan = (content: string) =>
    update(client, "t", "plan", {
      entries: [
        { content: "Back up", status: "pending" },
        { content, status: "pending" },
      ],
    });
  plan("Drop the table");
  const { id: stepId } = log.state().runs.get("t")!.plans[0]!.steps[1]!;
  log.decide(ada, {
    id: "comment",
    runId: "t",
    type: "comment",
    anchor: { type: "plan-step", version: 1, stepId },
    body: "Too risky",
  });
  update(client, "t", "plan", { entries: [{ content: "Back up", status: "pending" }] });
  void client.requestPermission(permission());
  await answer(log, client, revise);
  await settled();
  expect(sent).toEqual(["Smaller\nDrop the table: Too risky"]);
});

test("keeps the files in messages and tool results", () => {
  const { log, client } = setup();
  const image = { type: "image", mimeType: "image/png", data: "iVBO" };
  const link = {
    type: "resource_link",
    uri: "https://a.test/clip.mp4",
    name: "clip.mp4",
    mimeType: "video/mp4",
  };
  update(client, "t", "user_message_chunk", { content: image });
  update(client, "t", "user_message_chunk", text("What is this?"));
  update(client, "t", "tool_call", {
    toolCallId: "c",
    title: "Record",
    status: "completed",
    content: [{ type: "content", content: link }],
  });
  const { messages } = log.state().runs.get("t")!;
  expect(messages[0]!.parts).toMatchObject([
    { type: "file", kind: "image", url: "data:image/png;base64,iVBO" },
    { type: "text", text: "What is this?" },
  ]);
  expect(messages[1]!.parts).toMatchObject([
    {
      type: "tool-call",
      status: "done",
      files: [{ kind: "video", url: link.uri, name: link.name, mediaType: link.mimeType }],
    },
  ]);
});

test("keeps text and files in the order they came, with or without a message id", () => {
  const { log, client } = setup();
  const content = { type: "image", mimeType: "image/png", data: "iVBO" };
  for (const [run, id] of [
    ["a", {}],
    ["b", { messageId: "m" }],
  ] as const)
    for (const kind of ["user_message_chunk", "agent_message_chunk"])
      for (const fields of [text("One"), { content }, text("Tw"), text("o"), { content }])
        update(client, run, kind, {
          ...fields,
          ...("messageId" in id ? { messageId: `${id.messageId}-${kind}` } : {}),
        });
  for (const run of ["a", "b"]) {
    const { messages } = log.state().runs.get(run)!;
    for (const from of ["user", "assistant"])
      expect(
        messages
          .filter((message) => message.from === from)
          .flatMap(({ parts }) =>
            parts.map((part) => (part.type === "text" ? part.text : part.type)),
          ),
      ).toEqual(["One", "file", "Two", "file"]);
  }
});

test("a tool's files arrive with its input, and later content replaces them", () => {
  const { log, client } = setup();
  const call = () => log.state().runs.get("t")!.messages[0]!.parts[0];
  const image = { type: "image", mimeType: "image/png", data: "iVBO" };
  update(client, "t", "tool_call", { toolCallId: "c", title: "Draw", status: "in_progress" });
  update(client, "t", "tool_call_update", {
    toolCallId: "c",
    rawInput: { of: "cat" },
    content: [{ type: "content", content: image }],
  });
  expect(call()).toMatchObject({ files: [{ kind: "image" }] });
  update(client, "t", "tool_call_update", {
    toolCallId: "c",
    status: "completed",
    content: [{ type: "content", ...text("No image") }],
  });
  expect(call()).toMatchObject({ output: "No image" });
  expect(call()).not.toHaveProperty("files");
});

test("keeps a picture, a thought and an answer that share an id", () => {
  const { log, client } = setup();
  const messageId = "m";
  const content = { type: "image", mimeType: "image/png", data: "iVBO" };
  update(client, "t", "agent_message_chunk", { messageId, content });
  update(client, "t", "agent_thought_chunk", { messageId, ...text("Hm") });
  update(client, "t", "agent_message_chunk", { messageId, ...text("A cat") });
  const { messages } = log.state().runs.get("t")!;
  expect(messages).toHaveLength(1);
  expect(messages[0]!.parts).toMatchObject([
    { type: "file" },
    { type: "reasoning", text: "Hm" },
    { type: "text", text: "A cat" },
  ]);
});

test("goes on after the store refuses an event a person made", async () => {
  const store = createMemoryRunStore();
  const refused = Promise.withResolvers<void>();
  const log = connectRunLog(
    {
      ...store,
      append: (events) =>
        events.some(({ type }) => type === "comment")
          ? Promise.reject(new RunStoreError("refused", "Read only"))
          : store.append(events),
    },
    { onError: () => refused.resolve() },
  );
  const client = createAcpClient(log, {
    agentId: "coder",
    title: "Fix",
    prompt: async () => ({ stopReason: "end_turn" }),
  });
  update(client, "t", "agent_message_chunk", text("One"));
  comment(log);
  update(client, "t", "agent_message_chunk", text(" two"));
  await refused.promise;
  for (const word of [" three", " four"]) update(client, "t", "agent_message_chunk", text(word));
  expect(partsIn(log)).toMatchObject([{ text: "One two three four" }]);
  await log.close();
});
