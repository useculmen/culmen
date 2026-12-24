import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createAnnouncer } from "./announce.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const setUp = () => {
  const said: string[] = [];
  const announcer = createAnnouncer((text, { urgent }) => said.push(urgent ? `! ${text}` : text));
  return { said, announcer };
};

it("reads what arrives together in order of priority, one after another", () => {
  const { said, announcer } = setUp();
  announcer.say("Tests ran", { priority: "whenever" });
  announcer.say("Response ready");
  announcer.say("Allow drop_table to run?", { priority: "now" });
  expect(said).toEqual([]);
  vi.advanceTimersByTime(100);
  expect(said).toEqual(["! Allow drop_table to run?"]);
  vi.advanceTimersByTime(1500);
  expect(said).toHaveLength(1);
  vi.advanceTimersByTime(3000);
  expect(said).toEqual(["! Allow drop_table to run?", "Response ready", "Tests ran"]);
});

it("reads an urgent message at once while another is being read", () => {
  const { said, announcer } = setUp();
  announcer.say("A long summary of the work. ".repeat(10));
  vi.advanceTimersByTime(1000);
  announcer.say("Allow drop_table to run?", { priority: "now" });
  vi.advanceTimersByTime(100);
  expect(said.at(-1)).toBe("! Allow drop_table to run?");
  announcer.say("Which region?", { priority: "now" });
  vi.advanceTimersByTime(100);
  expect(said).toHaveLength(2);
  vi.advanceTimersByTime(1500);
  expect(said.at(-1)).toBe("! Which region?");
});

it("keeps only the newest message of a topic and never lowers its priority", () => {
  const { said, announcer } = setUp();
  announcer.say("Working", { topic: "run", priority: "now" });
  announcer.say("Done", { topic: "run", priority: "whenever" });
  const withdraw = announcer.say("Saved", { topic: "form" });
  withdraw();
  vi.advanceTimersByTime(5000);
  expect(said).toEqual(["! Done"]);
});

it("withdraws only the message it was given, and not the one that took its place", () => {
  const { said, announcer } = setUp();
  const withdraw = announcer.say("Allow bash?", { topic: "bash" });
  announcer.say("Allow bash?", { topic: "bash" });
  withdraw();
  announcer.say("Failed", { topic: "run" });
  announcer.say("Running", { topic: "run", level: "full" });
  vi.advanceTimersByTime(5000);
  expect(said).toEqual(["Allow bash?"]);
});

it("lets newer urgent text of a topic interrupt the older one", () => {
  const { said, announcer } = setUp();
  announcer.say("Moved to Monday, 9 o'clock in the morning", { topic: "move", priority: "now" });
  vi.advanceTimersByTime(100);
  announcer.say("Moved to Tuesday", { topic: "move", priority: "now" });
  vi.advanceTimersByTime(100);
  expect(said.at(-1)).toBe("! Moved to Tuesday");
});

it("lets an approval through while a person keeps moving something", () => {
  const { said, announcer } = setUp();
  const move = (to: number) =>
    announcer.say(`Moved Invoice review to position ${to}`, { topic: "move", priority: "now" });
  move(1);
  vi.advanceTimersByTime(200);
  announcer.say("Allow bash?", { priority: "now", level: "quiet" });
  for (const to of [2, 3, 4, 5]) {
    move(to);
    vi.advanceTimersByTime(500);
  }
  expect(said).toContain("! Allow bash?");
});

it("answers a person's own action at once after a key", () => {
  const { said, announcer } = setUp();
  announcer.say("A long summary of the work. ".repeat(10));
  vi.advanceTimersByTime(100);
  announcer.say("Response ready");
  announcer.interrupt();
  announcer.say("Copied", { level: "quiet" });
  vi.advanceTimersByTime(100);
  expect(said.at(-1)).toBe("Copied");
});

it("reads newer text of a topic at once after a key, which cuts the older one short", () => {
  const { said, announcer } = setUp();
  announcer.say("Week 1, Delivered, 420 orders", { topic: "chart" });
  vi.advanceTimersByTime(100);
  announcer.say("Response ready", { topic: "run" });
  announcer.interrupt();
  announcer.say("Week 2, Delivered, 435 orders", { topic: "chart" });
  vi.advanceTimersByTime(100);
  expect(said.at(-1)).toBe("Week 2, Delivered, 435 orders");
  vi.advanceTimersByTime(5000);
  expect(said.at(-1)).toBe("Response ready");
});

it("reads a topic that never stops changing", () => {
  const { said, announcer } = setUp();
  for (let count = 1; count <= 10; count++) {
    announcer.say(`${count} results`, { topic: "count" });
    vi.advanceTimersByTime(50);
  }
  expect(said).toEqual(["2 results"]);
});

it("skips background news that is out of date once there is room for it", () => {
  const { said, announcer } = setUp();
  announcer.say("A long summary of the work. ".repeat(10));
  vi.advanceTimersByTime(100);
  announcer.say("Read a file", { priority: "whenever" });
  vi.advanceTimersByTime(20_000);
  expect(said).toHaveLength(1);
});

it("says as much as the level asks for", () => {
  const { said, announcer } = setUp();
  const report = () => {
    announcer.say("Step finished", { level: "full", topic: 1 });
    announcer.say("Response ready", { full: "Response ready. The totals match.", topic: 2 });
    announcer.say("Allow it?", { level: "quiet", topic: 3 });
    vi.advanceTimersByTime(20_000);
    return said.splice(0);
  };
  expect(report()).toEqual(["Response ready", "Allow it?"]);
  announcer.setLevel("quiet");
  expect(report()).toEqual(["Allow it?"]);
  announcer.setLevel("full");
  expect(report()).toEqual(["Step finished", "Response ready. The totals match.", "Allow it?"]);
});

it("repeats the last message and remembers the ones before it", () => {
  const { said, announcer } = setUp();
  announcer.repeat();
  announcer.say("Saved");
  vi.advanceTimersByTime(5000);
  announcer.say("  Sent\n to Ada ");
  vi.advanceTimersByTime(5000);
  announcer.repeat();
  announcer.repeat();
  vi.advanceTimersByTime(5000);
  expect(said).toEqual(["Saved", "Sent to Ada", "! Sent to Ada"]);
  expect(announcer.history().map(({ text }) => text)).toEqual(["Saved", "Sent to Ada"]);
});

it("waits while other sound plays, and lets only an urgent message through", () => {
  const { said, announcer } = setUp();
  const releaseVoice = announcer.hold();
  const releasePerson = announcer.hold();
  announcer.say("1 of 3 steps", { topic: "steps" });
  announcer.say("Read a file", { priority: "whenever" });
  vi.advanceTimersByTime(60_000);
  announcer.say("3 of 3 steps", { topic: "steps" });
  announcer.say("Allow it?", { priority: "now" });
  vi.advanceTimersByTime(60_000);
  expect(said).toEqual(["! Allow it?"]);
  releaseVoice();
  releaseVoice();
  vi.advanceTimersByTime(60_000);
  expect(said).toHaveLength(1);
  releasePerson();
  vi.advanceTimersByTime(60_000);
  expect(said).toEqual(["! Allow it?", "3 of 3 steps"]);
});
