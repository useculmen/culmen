import { expect, test } from "vitest";
import { summarizeToolCalls } from "./tool-call-group.ts";
import type { ToolCallStatus } from "./tool-call.ts";

const calls = (...statuses: ToolCallStatus[]) =>
  statuses.map((status, index) => ({ id: String(index), tool: `tool_${index}`, status }));

const label = (statuses: ToolCallStatus[], duration?: number) =>
  summarizeToolCalls(calls(...statuses), { duration }).label;

const status = (...statuses: ToolCallStatus[]) => summarizeToolCalls(calls(...statuses)).status;

const spoken = (...statuses: ToolCallStatus[]) => summarizeToolCalls(calls(...statuses)).spoken;

test("says how long the calls took only when the app says so, and once all are over", () => {
  expect(label(["done", "done"])).toBe("2 steps");
  expect(label(["done", "done"], 72)).toBe("2 steps, 1m 12s");
  expect(label(["done", "failed"], 0.4)).toBe("2 steps, 0.4s");
  expect(label(["done", "running"], 12)).toBe("2 steps");
  expect(label(["done", "waiting"], 12)).toBe("2 steps");
});

test("follows the locale for numbers, times and lists", () => {
  const german = summarizeToolCalls(calls("done", "done"), {
    duration: 1.5,
    locale: "de",
  });
  expect(german.label).toMatch(/1,5/);
  expect(german.spoken.progress).toMatch(/1,5 Sekunden/);
});

test("puts what a person must do first, then what runs, then what went wrong", () => {
  expect(status("failed", "running", "waiting")).toBe("waiting");
  expect(status("failed", "running", "preparing")).toBe("running");
  expect(status("done", "canceled", "denied", "failed")).toBe("failed");
  expect(status("done", "done")).toBe("done");
});

test("counts every outcome that is not a success, also while others run", () => {
  const { activity, outcomes } = summarizeToolCalls(
    calls("failed", "failed", "denied", "canceled", "waiting", "running"),
  );
  expect(activity).toBe("Running tool_5");
  expect(outcomes.map((outcome) => outcome.label)).toEqual([
    "1 waiting for you",
    "2 failed",
    "1 denied",
    "1 canceled",
  ]);
});

test("speaks of one problem by its tool and of several by their number", () => {
  expect(spoken("done", "failed").problems).toBe("tool_1: Failed");
  expect(spoken("denied", "failed", "failed", "canceled").problems).toBe("2 failed, 1 denied");
  expect(spoken("done", "running").progress).toBe("2 steps, Running tool_1");
  expect(spoken("done", "waiting").progress).toBe("");
});

test("says at the end how many calls were canceled", () => {
  expect(spoken("done", "canceled").progress).toBe("2 steps, 1 canceled");
  expect(spoken("canceled", "running").progress).toBe("2 steps, Running tool_1");
});
