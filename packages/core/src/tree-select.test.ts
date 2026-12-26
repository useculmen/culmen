import { expect, test } from "vitest";
import { treeSelectMessages } from "./messages/tree-select.ts";
import { translateGroup } from "./translate.ts";
import { chosenValues, createTreeChoices, describeChosen } from "./tree-select.ts";

const choices = createTreeChoices([
  {
    value: "engineering",
    label: "Engineering",
    children: [
      {
        value: "platform",
        label: "Platform",
        children: [
          { value: "build", label: "Build" },
          { value: "cloud", label: "Cloud" },
        ],
      },
      { value: "mobile", label: "Mobile" },
    ],
  },
  { value: "design", label: "Design" },
  { value: "legal", label: "Legal", disabled: true },
]);

test("names a branch in place of everything in it", () => {
  expect(choices.namesOf("platform")).toEqual(["Platform"]);
  expect(choices.namesOf(["cloud", "build", "design"])).toEqual(["Platform", "Design"]);
  expect(choices.namesOf(["build", "cloud", "mobile"])).toEqual(["Engineering"]);
  expect(choices.namesOf(["mobile", "build"])).toEqual(["Build", "Mobile"]);
  expect(choices.namesOf(null)).toEqual([]);
  expect(choices.namesOf([])).toEqual([]);
});

test("names a value that is not in the tree by itself", () => {
  expect(choices.namesOf("sales")).toEqual(["sales"]);
  expect(choices.namesOf(["sales", "design"])).toEqual(["Design", "sales"]);
});

test("opens the branches above the first choice and those that were open", () => {
  expect(choices.openFor("cloud", [])).toEqual(["engineering", "platform"]);
  expect(choices.openFor(["mobile", "cloud"], ["platform"])).toEqual(["platform", "engineering"]);
  expect(choices.openFor("sales", [])).toEqual([]);
  expect(choices.openFor(["sales", "mobile"], [])).toEqual(["engineering"]);
});

test("toggles one choice", () => {
  expect(choices.toggle(["build"], "design").toSorted()).toEqual(["build", "design"]);
  expect(choices.toggle(["build", "design"], "design")).toEqual(["build"]);
});

test("keeps the chosen values that are not in the tree", () => {
  expect(choices.withUnknown(["sales", "design"], ["design", "build"])).toEqual([
    "design",
    "build",
    "sales",
  ]);
  expect(choices.withUnknown(["sales", "design"], [])).toEqual(["sales"]);
});

test("counts a value given twice once", () => {
  expect(chosenValues(["design", "build", "design"])).toEqual(["design", "build"]);
});

test("sums up more than two names, or lists them all", () => {
  const t = translateGroup(treeSelectMessages, "en");
  const names = ["Platform", "Design", "Mobile"];
  expect(describeChosen(names, t, "en", false)).toBe("Platform, Design, and 1 more");
  expect(describeChosen(names, t, "en", true)).toBe("Platform, Design, and Mobile");
  expect(describeChosen(names.slice(0, 2), t, "en", false)).toBe("Platform and Design");
});
