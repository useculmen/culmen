import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Reference } from "../../reference.ts";
import type { AgentTool, Operator, ToolResult } from "../bridge/index.ts";
import type {
  HeardMessage,
  VoiceCall,
  VoiceConnection,
  VoiceEvent,
} from "../voice-session/session.ts";
import { operateByVoice } from "./link.ts";
import type { PointedMoment, Pointing } from "./pointing.ts";
import type { PointedSpeech } from "./speech.ts";

const row = (id: string): Reference => ({ surface: "list", kind: "items", items: [id], label: id });

const heard: HeardMessage = { id: "a", text: "", playedFor: 0 };

const setup = async (tools: Partial<AgentTool>[] = []) => {
  const moments: PointedMoment[] = [];
  const marked: string[][] = [];
  const stopPointing = vi.fn();
  const pointing: Pointing = {
    start: () => stopPointing,
    point: () => undefined,
    moments: () => moments,
    mark: (shown) => marked.push(shown.map(({ reference }) => reference.label)),
    now: () => performance.now(),
  };
  const operator = {
    agent: () => ({ tools: () => tools }),
    onOffersChange: () => () => undefined,
  } as unknown as Operator;
  const answers = new Map<string, ToolResult>();
  const passed: VoiceEvent[] = [];
  const cut = vi.fn();
  const controller = new AbortController();
  let connection!: VoiceConnection;
  const call: VoiceCall = await operateByVoice(
    {
      connect: async (given) => {
        connection = given;
        return {
          sound: {} as MediaStream,
          cut,
          close: () => undefined,
          answer: (id, result) => answers.set(id, result),
        };
      },
    },
    { operator, agent: { id: "helper" }, pointing },
  ).connect({
    microphone: {} as MediaStream,
    signal: controller.signal,
    onEvent: (event) => {
      passed.push(event);
      if (event.type === "interrupted") call.cut(heard);
    },
  });
  const send = (event: VoiceEvent) => connection.onEvent(event);
  const rest = (id: string, from: number, to?: number) =>
    moments.push({ reference: row(id), by: "rest", from, ...(to !== undefined && { to }) });
  const say = async (id: string, text: string, length = 2000) => {
    const start = performance.now();
    await vi.advanceTimersByTimeAsync(300);
    send({ type: "person-started", id });
    await vi.advanceTimersByTimeAsync(length + 200);
    send({ type: "person-stopped", id });
    send({ type: "person-text", id, text, done: true });
    return start;
  };
  const use = async (tool: string, input: Record<string, unknown> = {}) => {
    const id = `call-${answers.size}`;
    send({ type: "tool-call", id, tool, input });
    await vi.advanceTimersByTimeAsync(0);
    return answers.get(id);
  };
  const read = async () => (await use("readPointing"))!["speeches"] as PointedSpeech[];
  return {
    answers,
    call,
    connection,
    controller,
    cut,
    marked,
    moments,
    passed,
    read,
    rest,
    say,
    send,
    stopPointing,
    use,
  };
};

const offered = (name: string, effect: AgentTool["effect"], run: AgentTool["run"]) => ({
  name,
  effect,
  run,
  description: name,
  inputSchema: {},
  offered: { summary: name, check: () => [] },
});

const untilStopped: AgentTool["run"] = (_, { signal } = {}) =>
  new Promise((resolve) => {
    signal!.addEventListener("abort", () =>
      resolve({ ok: false, error: (signal!.reason as Error).message }),
    );
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  vi.advanceTimersByTime(10_000);
});

afterEach(() => {
  vi.useRealTimers();
});

test("puts each thing at the word that was spoken while the person pointed at it", async () => {
  const { rest, say, read, passed, marked } = await setup();
  const now = performance.now();
  rest("copy", now + 100, now + 700);
  rest("draw", now + 1300, now + 2000);
  await say("p", "Make this wait for that");
  expect(await read()).toEqual([
    {
      said: "Make ⟨1⟩ this wait for ⟨2⟩ that",
      pointed: [
        { mark: 1, ...row("copy") },
        { mark: 2, ...row("draw") },
      ],
    },
  ]);
  expect(passed.find(({ type }) => type === "person-text")).toMatchObject({
    text: "Make this wait for that [copy, draw]",
  });
  expect(marked.at(-1)).toEqual(["copy", "draw"]);
});

test("gives a sweep over several things one mark, and a press counts more than a rest", async () => {
  const { rest, say, read, moments } = await setup();
  const now = performance.now();
  rest("copy", now, now + 300);
  rest("draw", now + 400, now + 800);
  await say("p", "Move these to March");
  expect((await read())[0]!.pointed.map(({ mark, label }) => [mark, label])).toEqual([
    [1, "copy"],
    [1, "draw"],
  ]);
  moments.push({ reference: row("build"), by: "press", from: now + 500, to: now + 500 });
  expect((await read())[0]!.pointed.map(({ label }) => label)).toEqual(["build"]);
});

test("keeps where the pointer was before apart from what the person pointed at", async () => {
  const { rest, say, read, marked } = await setup();
  rest("talk", performance.now() - 5000);
  await say("p", "Push this out by two days");
  expect(await read()).toEqual([
    { said: "Push this out by two days", pointed: [], pointedBefore: row("talk") },
  ]);
  expect(marked.at(-1)).toEqual(["talk"]);
});

test("uses the times of the service when it sends them, however late they arrive", async () => {
  const { rest, send, read } = await setup();
  const now = performance.now();
  await vi.advanceTimersByTimeAsync(300);
  send({ type: "person-started", id: "early", at: 0 });
  send({ type: "person-text", id: "early", text: "", done: true });
  rest("copy", now + 1100, now + 1500);
  rest("draw", now + 2100, now + 2500);
  await vi.advanceTimersByTimeAsync(4000);
  send({ type: "person-started", id: "p", at: 1 });
  send({ type: "person-stopped", id: "p", at: 3 });
  const words = [
    { text: "This", start: 0.2, end: 0.5 },
    { text: "after", start: 0.6, end: 1 },
    { text: "that", start: 1.2, end: 1.6 },
  ];
  send({ type: "person-text", id: "p", text: "This after that", done: true, words });
  expect((await read())[0]!.said).toBe("⟨1⟩ This after ⟨2⟩ that");
});

test("a late transcript shows what was pointed at in its own sentence", async () => {
  const { rest, send, passed, marked } = await setup();
  const now = performance.now();
  rest("copy", now, now + 800);
  await vi.advanceTimersByTimeAsync(300);
  send({ type: "person-started", id: "p1" });
  await vi.advanceTimersByTimeAsync(1200);
  send({ type: "person-stopped", id: "p1" });
  await vi.advanceTimersByTimeAsync(1500);
  send({ type: "person-started", id: "p2" });
  rest("draw", performance.now());
  await vi.advanceTimersByTimeAsync(300);
  send({ type: "person-text", id: "p1", text: "Move this", done: true });
  expect(passed.at(-1)).toMatchObject({ text: "Move this [copy]" });
  expect(marked).toEqual([[], []]);
});

test("refuses a call that answers an earlier sentence", async () => {
  const run = vi.fn(async () => ({ ok: true }));
  const { say, send, answers } = await setup([offered("move", "change", run)]);
  await say("p1", "Move this");
  await say("p2", "No, wait");
  send({ type: "tool-call", id: "old", tool: "move", input: {}, after: "p1" });
  send({ type: "tool-call", id: "new", tool: "move", input: {}, after: "p2" });
  await vi.advanceTimersByTimeAsync(0);
  expect(answers.get("old")).toMatchObject({ ok: false });
  expect(answers.get("new")).toEqual({ ok: true });
  expect(run).toHaveBeenCalledOnce();
});

test("waits for the words, and leaves out a cough", async () => {
  const { say, send, use, answers, read } = await setup();
  await say("p1", "Move this");
  send({ type: "person-started", id: "p2" });
  send({ type: "person-stopped", id: "p2" });
  expect(await use("readPointing")).toBeUndefined();
  send({ type: "person-text", id: "p2", text: "", done: true });
  send({ type: "person-stopped", id: "p2" });
  await vi.advanceTimersByTimeAsync(0);
  expect(answers.get("call-0")).toMatchObject({ ok: true, speeches: [{ said: "Move this" }] });
  expect(await read()).toHaveLength(1);
});

test("stops a change when the person speaks again, and takes none until they are done", async () => {
  const run = vi.fn(untilStopped);
  const { say, send, use, answers } = await setup([offered("move", "change", run)]);
  await say("p1", "Move this");
  await use("move");
  send({ type: "person-started", id: "p2" });
  await vi.advanceTimersByTimeAsync(0);
  expect(answers.get("call-0")).toMatchObject({ ok: false });
  expect((await use("move"))!.error).toMatch(/^The person is speaking/);
  expect(run).toHaveBeenCalledOnce();
  send({ type: "person-text", id: "p2", text: "No, this", done: true });
  await use("move");
  expect(run).toHaveBeenCalledTimes(2);
});

test("a spoken word does not end or answer a wait for a person's press", async () => {
  const { say, send, use, answers } = await setup([offered("send", "consequential", untilStopped)]);
  await say("p1", "Send it");
  await use("send");
  await say("p2", "Yes, go on");
  send({ type: "interrupted" });
  await vi.advanceTimersByTimeAsync(0);
  expect(answers.size).toBe(0);
});

test("an interruption stops a running change", async () => {
  const { say, send, use, answers } = await setup([offered("move", "change", untilStopped)]);
  await say("p1", "Move this");
  await use("move");
  expect(answers.size).toBe(0);
  send({ type: "interrupted" });
  await vi.advanceTimersByTimeAsync(0);
  expect(answers.get("call-0")).toMatchObject({ ok: false });
});

test("counts what was pointed at just before and just after the sentence", async () => {
  const { rest, say, read } = await setup();
  const now = performance.now();
  rest("too early", now - 1600, now - 1300);
  rest("early", now - 1400, now - 1100);
  rest("late", now + 2900, now + 3200);
  rest("too late", now + 3100, now + 3400);
  await say("p", "Move these");
  await vi.advanceTimersByTimeAsync(1500);
  expect((await read())[0]!.pointed.map(({ label }) => label)).toEqual(["early", "late"]);
});

test("Stop holds back every call until the person speaks, and an interruption does not", async () => {
  const run = vi.fn(async () => ({ ok: true }));
  const { call, cut, say, send, use } = await setup([offered("move", "change", run)]);
  await say("p1", "Move this");
  call.cut(heard);
  expect(cut).toHaveBeenCalledExactlyOnceWith(heard);
  expect((await use("move"))!.error).toMatch(/^The person stopped you/);
  await say("p2", "Go on");
  expect(await use("move")).toEqual({ ok: true });
  send({ type: "interrupted" });
  expect(cut).toHaveBeenCalledTimes(2);
  expect(await use("move")).toEqual({ ok: true });
});

test("offers the app's actions and not the tools for its controls", async () => {
  const press = { ...offered("press", "change", untilStopped), offered: undefined };
  const { connection, use, controller, stopPointing } = await setup([
    offered("move", "change", untilStopped),
    press as never,
  ]);
  expect(connection.tools!.current().map(({ name }) => name)).toEqual(["readPointing", "move"]);
  expect(await use("press")).toMatchObject({ ok: false });
  controller.abort();
  expect(stopPointing).toHaveBeenCalled();
});
