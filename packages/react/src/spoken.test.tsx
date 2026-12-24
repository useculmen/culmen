import { sharedAnnouncer } from "@culmen/core";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AgentStatus } from "./agent-status/agent-status.tsx";
import { mountWith } from "./story-support/mount.tsx";
import { ToolCall } from "./tool-call/tool-call.tsx";

let dispose = () => {};

beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }));

afterEach(() => {
  dispose();
  vi.advanceTimersByTime(60_000);
  Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  vi.useRealTimers();
  document.body.replaceChildren();
});

function show<T>(first: T, view: (given: T) => ReactNode) {
  const changing = mountWith(first, view, document.body);
  dispose = changing.dispose;
  return changing.set;
}

const hear = async (change: () => unknown) => {
  await change();
  await Promise.resolve();
  vi.advanceTimersByTime(60_000);
  return sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);
};

test("a tool reports only trouble, and every step at the level full", async () => {
  const set = show<"preparing" | "running" | "done" | "failed">("preparing", (status) => (
    <ToolCall tool="search" status={status} />
  ));
  expect(await hear(() => set("running"))).toEqual([]);
  expect(await hear(() => set("failed"))).toEqual(["next: search: Failed"]);
  sharedAnnouncer().setLevel("full");
  expect(await hear(() => set("done"))).toContain("next: search: Done");
});

test("two agents with the same status are read once, and two that differ each", async () => {
  const set = show<"running" | "waiting" | "failed">("running", (status) => (
    <>
      <AgentStatus status={status} label={status === "failed" ? "Billing failed" : undefined} />
      <AgentStatus status={status} label={status === "failed" ? "Search failed" : undefined} />
    </>
  ));
  const waiting = await hear(() => set("waiting"));
  expect(waiting).toHaveLength(1);
  expect((await hear(() => set("failed"))).slice(1)).toEqual([
    "next: Billing failed",
    "next: Search failed",
  ]);
});

test("a status that is over before its turn is not read", async () => {
  const set = show<"running" | "waiting">("running", (status) => <AgentStatus status={status} />);
  const words = await hear(async () => {
    sharedAnnouncer().say("Allow drop_table to run?", { priority: "now" });
    set("waiting");
    await Promise.resolve();
    set("running");
  });
  expect(words).toEqual(["now: Allow drop_table to run?"]);
});
