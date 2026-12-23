import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { typingIndicatorMessages } from "./messages/typing-indicator.ts";
import { translateGroup } from "./translate.ts";
import { createTypingAnnouncer, describeTyping } from "./typing.ts";

const t = translateGroup(typingIndicatorMessages, "en");

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const describe = (...names: string[]) => describeTyping(names, t, "en");

it("names up to three people", () => {
  expect(describe()).toBe("");
  expect(describe("Ada")).toBe("Ada is typing");
  expect(describe("Ada", "Ben")).toBe("Ada and Ben are typing");
  expect(describe("Ada", "Ben", "Cal")).toBe("Ada, Ben, and Cal are typing");
  expect(describe("Ada", "Ben", "Cal", "Dee")).toBe("Several people are typing");
});

it("announces once when typing starts after it is shown, and stays quiet for a while after", () => {
  const announce = vi.fn();
  const announcer = createTypingAnnouncer(announce);
  announcer.update("Dee is typing");
  announcer.update("");
  expect(announce).not.toHaveBeenCalled();
  announcer.update("Ada is typing");
  announcer.update("Ada and Ben are typing");
  expect(announce.mock.calls).toEqual([["Ada is typing"]]);
  vi.advanceTimersByTime(1000);
  expect(announce).toHaveBeenLastCalledWith("");
  announcer.update("");
  announcer.update("Ben is typing");
  expect(announce).toHaveBeenCalledTimes(2);
  announcer.update("");
  vi.advanceTimersByTime(30_000);
  announcer.update("Cal is typing");
  expect(announce).toHaveBeenLastCalledWith("Cal is typing");
});
