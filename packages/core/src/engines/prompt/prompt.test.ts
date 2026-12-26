import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { promptToText, type PromptValue } from "../../prompt.ts";
import { createImprovement, type ImprovementStage } from "./improvement.ts";
import {
  createPromptList,
  promptEntryKey,
  type PromptListSources,
  type PromptListState,
} from "./list.ts";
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

const template = (value: string) => ({ value, label: value, text: `${value} {{name}}` });
const command = (value: string) => ({ value, label: value });

const fail = () => Promise.reject(new Error("Offline"));
const never = () => new Promise<never>(() => {});
const bug = async () => [template("bug")];
const fix = async () => [command("fix")];

const slash = (sources: PromptListSources) => {
  let query: string | undefined;
  let state: PromptListState = { entries: [], isLoading: false };
  const fill = vi.fn();
  const list = createPromptList({
    menu: {
      getMatch: () => (query === undefined ? null : { trigger: "/", start: 0, end: 0, query }),
    },
    sources: () => ({ templatesLabel: "Templates", ...sources }),
    fill,
    onChange: (next) => {
      state = next;
    },
  });
  return {
    list,
    fill,
    type: (next: string | undefined) => {
      query = next;
      list.follow();
    },
    isLoading: () => state.isLoading,
    shown: () =>
      state.entries.map((entry) =>
        "type" in entry ? { [entry.label]: entry.items.map(({ label }) => label) } : entry.label,
      ),
  };
};

const loads = () => vi.advanceTimersByTimeAsync(200);

describe("the list that / opens", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  test("offers templates after the commands, also when one list is loaded", async () => {
    const { type, shown } = slash({
      commands: [command("fix"), command("explain")],
      templates: async (query) => [template(`${query}report`)],
    });
    type("f");
    expect(shown()).toEqual(["fix"]);
    await loads();
    expect(shown()).toEqual(["fix", { Templates: ["freport"] }]);
    const alone = slash({ templates: bug });
    alone.type("");
    expect(alone.isLoading()).toBe(true);
    await loads();
    expect(alone.shown()).toEqual(["bug"]);
    expect(alone.isLoading()).toBe(false);
  });

  test("offers the list that loaded when the other fails or never answers", async () => {
    for (const [sources, found] of [
      [{ commands: fail, templates: bug }, [{ Templates: ["bug"] }]],
      [{ commands: fix, templates: fail }, ["fix"]],
      [{ commands: fix, templates: never }, ["fix"]],
      [{ commands: never, templates: [template("bug")] }, [{ Templates: ["bug"] }]],
      [{ commands: fail, templates: fail }, []],
    ] as const) {
      const { type, shown, isLoading } = slash(sources);
      type("");
      await loads();
      expect(shown()).toEqual(found);
      expect(isLoading()).toBe(false);
    }
  });

  test("offers of an earlier answer only what matches until the next one is there", async () => {
    const { type, shown, list } = slash({
      commands: async (query) =>
        query === "" ? ["c0", "c1", "c2"].map(command) : [command("like c2")],
    });
    type("");
    await loads();
    type("c2");
    expect(shown()).toEqual(["c2"]);
    expect([list.offers("/", "c0", "c2"), list.offers("/", "c2", "c2")]).toEqual([false, true]);
    await loads();
    expect(shown()).toEqual(["like c2"]);
    type(undefined);
    type("");
    expect(shown()).toEqual([]);
  });

  test("keeps room for templates beside a long list of commands", () => {
    const { type, shown, isLoading } = slash({
      commands: Array.from({ length: 40 }, (_, index) => command(`c${index}`)),
      templates: [template("bug"), template("cost")],
    });
    type("");
    expect(shown()).toHaveLength(9);
    type("c");
    expect(shown().at(-1)).toEqual({ Templates: ["cost"] });
    type("c39");
    expect(shown()).toEqual(["c39"]);
    expect(isLoading()).toBe(false);
  });

  test("keeps the menu closed while nothing matches and open while something does", () => {
    const { type, list } = slash({ commands: [command("fix")], templates: [template("bug")] });
    const canChangeTo = (open: boolean) => {
      const cancel = vi.fn();
      list.onOpenChange(open, { cancel });
      return cancel.mock.calls.length === 0;
    };
    for (const [query, isOpen] of [
      ["f", true],
      ["fz", false],
    ] as const) {
      type(query);
      expect([canChangeTo(true), canChangeTo(false)]).toEqual([isOpen, !isOpen]);
    }
    type("f");
    type(undefined);
    expect(canChangeTo(false)).toBe(true);
  });
});

test("gives no option the key of the templates group", () => {
  const group = { type: "group" as const, label: "Templates", items: [] };
  expect(promptEntryKey(command("group"))).not.toBe(promptEntryKey(group));
});
