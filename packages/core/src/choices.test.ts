import { expect, test } from "vitest";
import { choiceScore, groupChoices } from "./choices.ts";

test("lists each group once, where its first choice stands", () => {
  const bug = { value: "bug", label: "Bug", group: "Type" };
  const high = { value: "high", label: "High", group: "Priority" };
  const docs = { value: "docs", label: "Docs", group: "Type" };
  expect(groupChoices(["None", bug, high, docs])).toEqual([
    { value: "None", label: "None" },
    { type: "group", label: "Type", items: [bug, docs] },
    { type: "group", label: "Priority", items: [high] },
  ]);
});

const found = (labels: readonly string[], query: string) =>
  labels
    .map((label) => ({ label, score: choiceScore({ label }, query) }))
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .map(({ label }) => label);

test("puts an exact match first, then a start, then the inside, and keeps the order of equals", () => {
  expect(found(["Romania", "Omani Republic", "Old Oman", "Oman"], "oman")).toEqual([
    "Oman",
    "Omani Republic",
    "Romania",
    "Old Oman",
  ]);
  expect(found(["Norway and Svalbard", "Norway"], "nor")).toEqual([
    "Norway and Svalbard",
    "Norway",
  ]);
});

test("finds a label with a letter left out, but only from three letters", () => {
  expect(found(["Norway", "Peru"], "nrway")).toEqual(["Norway"]);
  expect(found(["Norway"], "nw")).toEqual([]);
});

test("matches keywords as written, below the same match in a label", () => {
  const model = { label: "Small", keywords: ["Reads long documents"] };
  expect(choiceScore(model, "long")).toBeGreaterThan(0);
  expect(choiceScore(model, "long")).toBeLessThan(choiceScore({ label: "Very long" }, "long"));
  expect(choiceScore(model, "rlgd")).toBe(0);
});
