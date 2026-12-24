import { expect, test } from "vitest";
import { createRunLog, createRunReplay, type MessageChange, type ReportedEvent } from "./index.ts";

const delta: MessageChange = { type: "delta", messageId: "m", partId: "t", delta: "a" };

const message: MessageChange = {
  type: "message",
  message: {
    id: "m",
    from: "assistant",
    parts: [{ type: "text", id: "t", text: "", streaming: true }],
  },
};

const events: ReportedEvent[] = [
  { id: "1", runId: "r", at: 100, type: "run.started", agentId: "writer", title: "Write" },
  { id: "2", runId: "r", at: 110, type: "message", change: message },
  { id: "3", runId: "r", at: 120, type: "message", change: delta },
  { id: "4", runId: "r", at: 115, type: "message", change: delta },
  { id: "5", runId: "r", at: 130, type: "run.status", status: "waiting" },
  { id: "6", runId: "r", at: 9000, type: "run.status", status: "running" },
  { id: "7", runId: "r", at: 9010, type: "run.status", status: "done" },
];

const recorded = () => {
  const log = createRunLog();
  for (const event of events) log.report(event);
  return { log, replay: createRunReplay(log) };
};

test("finds the last event of any moment, also when an agent's clock goes back", () => {
  const { replay } = recorded();
  expect([99, 100, 119, 120, 5000, 9999].map(replay.seqAt)).toEqual([0, 1, 2, 4, 5, 7]);
});

test("follows a log that is still growing", () => {
  const log = createRunLog();
  const replay = createRunReplay(log);
  expect(replay.range()).toBeUndefined();
  expect(replay.advance(5, 10)).toBe(5);
  for (const event of events) log.report(event);
  expect(replay.range()).toEqual({ start: 100, end: 9010 });
  log.report({ id: "8", runId: "r", at: 9500, type: "run.status", status: "failed" });
  expect(replay.range()).toEqual({ start: 100, end: 9500 });
  expect(replay.stateAt(9400).runs.get("r")!.status).toBe("done");
  expect(replay.stateAt(9500)).toBe(log.state());
});

test("steps from change to change and passes over streamed text", () => {
  const { replay } = recorded();
  const visited = [100];
  for (let time = replay.step(100, "next"); time !== undefined; time = replay.step(time, "next"))
    visited.push(time);
  expect(visited).toEqual([100, 110, 130, 9000, 9010]);
  expect(replay.step(9005, "previous")).toBe(9000);
  expect(replay.step(9000, "previous")).toBe(130);
  expect(replay.step(100, "previous")).toBeUndefined();
});

test("steps once over changes at the same time", () => {
  const { log, replay } = recorded();
  log.report({ id: "8", runId: "r", at: 9500, type: "run.status", status: "running" });
  log.report({ id: "9", runId: "r", at: 9500, type: "run.status", status: "done" });
  log.report({ id: "10", runId: "r", at: 9600, type: "run.titled", title: "Written" });
  expect(replay.step(9010, "next")).toBe(9500);
  expect(replay.step(9600, "previous")).toBe(9500);
  expect(replay.step(9500, "previous")).toBe(9010);
});

test("steps only over the changes that the app shows", () => {
  const { log } = recorded();
  const replay = createRunReplay(log, { isStep: (event) => event.type === "run.status" });
  expect(replay.step(100, "next")).toBe(130);
  expect(replay.range()).toEqual({ start: 100, end: 9010 });
});

test("plays on, cuts long waits short and stops at the end", () => {
  const { replay } = recorded();
  expect(replay.advance(100, 25)).toBe(125);
  expect(replay.advance(125, 100)).toBe(225);
  expect(replay.advance(125, 100, { longestGap: 50 })).toBe(9010);
  expect(replay.advance(125, 40, { longestGap: 50 })).toBe(165);
  expect(replay.advance(125, 57, { longestGap: 50 })).toBe(9002);
  expect(replay.advance(500, 1, { longestGap: 50 })).toBe(9001);
  expect(replay.advance(9010, 10)).toBe(9010);
});
