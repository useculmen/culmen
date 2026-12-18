import { describe, expect, it } from "vitest";
import { filterPromptSuggestions, findPromptTrigger, insertPromptSuggestion } from "./prompt.ts";

describe("prompt suggestions", () => {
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
    expect(filterPromptSuggestions(people, "Hop").map((person) => person.value)).toEqual(["grace"]);
    expect(filterPromptSuggestions(people, "")).toHaveLength(2);
  });

  it("replaces the typed word with the suggestion and a space", () => {
    const trigger = findPromptTrigger("ask @ad there", 7)!;
    expect(insertPromptSuggestion("ask @ad there", 6, trigger, "ada")).toEqual({
      text: "ask @ada there",
      caret: 9,
    });
  });
});
