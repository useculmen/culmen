import { expect, test, vi } from "vitest";
import { promptToText, type PromptValue } from "../../prompt.ts";
import { createImprovement, type ImprovementStage } from "./improvement.ts";
import { promptTriggers } from "./options.ts";
import type { PromptImprover } from "./types.ts";

const settled = () => new Promise((resolve) => setTimeout(resolve));

const improving = (improver: PromptImprover, start: PromptValue = ["fix it"]) => {
  let value = start;
  const stages: (ImprovementStage | undefined)[] = [];
  const improvement = createImprovement({
    value: () => value,
    improver: () => improver,
    write: (next) => {
      value = next;
      improvement.follow(next);
      return true;
    },
    onStage: (stage) => stages.push(stage),
    onStatus: () => {},
  });
  return { improvement, stages, text: () => promptToText(value) };
};

test("writes an improved prompt and keeps the one before it", async () => {
  const { improvement, stages, text } = improving(async () => " Fix the upload. ");
  await improvement.start();
  expect(text()).toBe("Fix the upload.");
  expect(stages.at(-1)).toEqual({ status: "done", before: ["fix it"] });
  improvement.follow(["Fix the upload. Now"]);
  expect(stages.at(-1)).toBeUndefined();
});

test("shows a streamed improvement as it grows and writes it once", async () => {
  const { improvement, stages, text } = improving(async function* () {
    yield "Fix ";
    yield "it all";
  });
  await improvement.start();
  expect(stages.slice(0, 3)).toEqual(
    ["", "Fix ", "Fix it all"].map((part) => ({ status: "running", text: part })),
  );
  expect(text()).toBe("Fix it all");
});

test("says when an improvement is empty, the same or an error, and leaves the prompt", async () => {
  for (const [improver, status] of [
    [async () => " ", "failed"],
    [async () => "fix it", "unchanged"],
    [() => Promise.reject(new Error("Offline")), "failed"],
  ] as const) {
    const { improvement, stages, text } = improving(improver);
    await improvement.start();
    expect(stages.at(-1)).toEqual({ status });
    expect(text()).toBe("fix it");
  }
});

test("aborts an improvement when the prompt changes under it", async () => {
  let signal: AbortSignal | undefined;
  const answer = Promise.withResolvers<string>();
  const { improvement, stages, text } = improving((_prompt, abort) => {
    signal = abort;
    return answer.promise;
  });
  const done = improvement.start();
  improvement.follow(["fix it now"]);
  expect(signal?.aborted).toBe(true);
  answer.resolve("Too late");
  await done;
  await settled();
  expect(text()).toBe("fix it");
  expect(stages.at(-1)).toBeUndefined();
});

test("offers only the lists the app gives, and loads emoji at the second letter", async () => {
  expect(promptTriggers({})).toEqual([]);
  const loadEmoji = vi.fn(async () => []);
  const triggers = promptTriggers({ mentions: [], commands: [], loadEmoji });
  expect(triggers.map(({ char }) => char)).toEqual(["@", "/", ":"]);
  const find = triggers[2]!.items as (query: string, options: object) => unknown;
  await find("s", {});
  expect(loadEmoji).not.toHaveBeenCalled();
  await find("sm", {});
  expect(loadEmoji).toHaveBeenCalledOnce();
});
