import { expect, test } from "vitest";
import { groupChoices } from "./choices.ts";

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
