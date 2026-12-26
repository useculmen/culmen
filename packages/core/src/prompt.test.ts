import { describe, expect, it } from "vitest";
import {
  canSubmitPrompt,
  filterPromptOptions,
  findPromptTrigger,
  insertPromptOption,
  isPromptEmpty,
  promptLength,
  matchesPromptOption,
  moveQueued,
  promptFromText,
  promptToText,
  quotePrompt,
  promptBlanks,
} from "./prompt.ts";

describe("prompt options", () => {
  it("finds a command at the start and a mention after a space", () => {
    expect(findPromptTrigger("  /sum", 6)).toEqual({ char: "/", start: 2, query: "sum" });
    expect(findPromptTrigger("ask @ad and", 7)).toEqual({ char: "@", start: 4, query: "ad" });
    expect(findPromptTrigger("ask /sum", 8)).toBeNull();
    expect(findPromptTrigger("mail ada@ex", 11)).toBeNull();
  });

  it("matches the value or any word of the label", () => {
    const people = [
      { value: "ada", label: "Ada Lovelace" },
      { value: "grace", label: "Grace Hopper" },
    ];
    expect(filterPromptOptions(people, "Hop").map((person) => person.value)).toEqual(["grace"]);
    expect(filterPromptOptions(people, "")).toHaveLength(2);
    expect(matchesPromptOption(people[0]!, "LOVE")).toBe(true);
    expect(matchesPromptOption(people[0]!, "ace")).toBe(false);
  });

  it("replaces the typed word with the option and a space", () => {
    const trigger = findPromptTrigger("ask @ad there", 7)!;
    expect(insertPromptOption("ask @ad there", 6, trigger, "ada")).toEqual({
      text: "ask @ada there",
      caret: 9,
    });
  });
});

const ada = { type: "mention", value: "ada", label: "Ada Lovelace" };

describe("prompt values", () => {
  it("writes tokens as links and leaves plain text as it is", () => {
    expect(promptToText(["Ask ", ada, " about /fix"])).toBe(
      "Ask [@Ada Lovelace](mention:ada) about /fix",
    );
    expect(promptToText([])).toBe("");
  });

  it("escapes what would read back as a token", () => {
    expect(
      promptToText([
        "see [@x](y:z) and C:\\",
        { type: "file", value: "a(1).ts", label: "[draft] a\\b" },
      ]),
    ).toBe("see \\[@x](y:z) and C:\\\\[@\\[draft\\] a\\\\b](file:a\\(1\\).ts)");
  });

  it.each([
    [[]],
    [["Ask ", ada, " about /fix"]],
    [[ada, ada]],
    [["see [@x](y:z) and C:\\", { type: "file", value: "a(1).ts", label: "[draft] a\\b" }, "\\"]],
    [["\\\\[@x](y:z)\\\\", ada, "\n[@"]],
  ])("reads back the value that it wrote: %j", (value) => {
    expect(promptFromText(promptToText(value))).toEqual(value);
  });

  it("leaves a half-written token and ordinary Markdown as text", () => {
    const text = "[@Ada](mention:ada and [a link](https://example.com)";
    expect(promptFromText(`${text} \\[@`)).toEqual([`${text} [@`]);
    expect(promptFromText("a\\\\ [@Ada")).toEqual(["a\\\\ [@Ada"]);
  });

  it("reads a long run of brackets and slashes in little time", () => {
    const started = performance.now();
    promptFromText("[@a](x:".repeat(20_000) + "\\".repeat(50_000));
    promptFromText(`${"[@".repeat(50_000)}${"\\".repeat(50_000)}`);
    promptFromText(`[@${"\\[@Z".repeat(50_000)}`);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("counts each token as one place in the length", () => {
    expect(promptLength([])).toBe(0);
    expect(promptLength(["Ask ", ada, " now"])).toBe(9);
  });

  it("is empty with only whitespace and no tokens", () => {
    expect(isPromptEmpty([])).toBe(true);
    expect(isPromptEmpty([" \n\t"])).toBe(true);
    expect(isPromptEmpty(["  ", ada])).toBe(false);
    expect(isPromptEmpty(["hi"])).toBe(false);
  });
});

describe("canSubmitPrompt", () => {
  const ready = { empty: false, attachments: [], streaming: false, disabled: false };

  it("sends text, or files alone, once every file is ready", () => {
    expect(canSubmitPrompt(ready)).toBe(true);
    expect(canSubmitPrompt({ ...ready, empty: true })).toBe(false);
    expect(canSubmitPrompt({ ...ready, empty: true, attachments: [{}] })).toBe(true);
    expect(canSubmitPrompt({ ...ready, attachments: [{ status: "ready" }, {}] })).toBe(true);
    expect(canSubmitPrompt({ ...ready, attachments: [{}, { status: "uploading" }] })).toBe(false);
    expect(canSubmitPrompt({ ...ready, attachments: [{ status: "failed" }] })).toBe(false);
  });

  it("never sends while a reply streams or the prompt is disabled", () => {
    expect(canSubmitPrompt({ ...ready, streaming: true })).toBe(false);
    expect(canSubmitPrompt({ ...ready, disabled: true })).toBe(false);
  });
});

describe("moveQueued", () => {
  const queue = ["one", "two", "three"].map((id) => ({ id, text: id }));

  it("moves a message one place and keeps the order at either end", () => {
    expect(moveQueued(queue, "two", -1)).toEqual(["two", "one", "three"]);
    expect(moveQueued(queue, "two", 1)).toEqual(["one", "three", "two"]);
    expect(moveQueued(queue, "one", -1)).toEqual(["one", "two", "three"]);
    expect(moveQueued(queue, "three", 1)).toEqual(["one", "two", "three"]);
    expect(moveQueued(queue, "gone", 1)).toEqual(["one", "two", "three"]);
  });
});

describe("quotePrompt", () => {
  const mention = { type: "mention", value: "ada", label: "Ada" };

  it("starts an empty draft with the quote and leaves a line to write on", () => {
    expect(quotePrompt([], "One\n\nTwo\n")).toEqual(["> One\n>\n> Two\n\n"]);
    expect(quotePrompt([" "], "One")).toEqual(["> One\n\n"]);
    expect(quotePrompt([], "One\rTwo\r\nThree")).toEqual(["> One\n> Two\n> Three\n\n"]);
  });

  it("puts the quote before what is written, mentions included", () => {
    expect(quotePrompt(["Why? ", mention, " knows"], "One")).toEqual([
      "> One\n\nWhy? ",
      mention,
      " knows",
    ]);
    expect(quotePrompt([mention, " knows"], "One")).toEqual(["> One\n\n", mention, " knows"]);
  });

  it("keeps an earlier quote apart from the new one", () => {
    expect(quotePrompt(quotePrompt(["Compare"], "One"), "Two")).toEqual([
      "> Two\n\n> One\n\nCompare",
    ]);
  });
});

it("finds the blanks of a prompt, counting a token as one character", () => {
  expect(promptBlanks(["Ask ", ada, " about {{ topic }} and {{when}}"])).toEqual([
    { name: "topic", start: 12, end: 23 },
    { name: "when", start: 28, end: 36 },
  ]);
  expect(promptBlanks(["{{}} {{ }} {one} {{a\nb}} {{", ada, "}}"])).toEqual([]);
});
