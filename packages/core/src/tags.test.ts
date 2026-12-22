import { expect, test } from "vitest";
import { addTags } from "./tags.ts";

test("splits pasted text, trims it and skips empty parts", () => {
  expect(addTags(["Bug"], " docs, ,help wanted\nqa\t").tags).toEqual([
    "Bug",
    "docs",
    "help wanted",
    "qa",
  ]);
});

test("reports what repeats a tag in any case and what no longer fits", () => {
  expect(addTags(["Bug"], "bug, docs, Docs, qa", 2)).toEqual({
    tags: ["Bug", "docs"],
    added: ["docs"],
    repeated: ["bug", "Docs"],
    left: ["qa"],
  });
});
