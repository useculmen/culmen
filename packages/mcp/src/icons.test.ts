import * as icons from "@culmen/icons";
import { expect, test } from "vitest";
import { searchIcons } from "./icons.ts";

test.each([
  ["trash", "delete"],
  ["settings icon", "settings"],
  ["log out", "logout"],
  ["human approval", "approval"],
  ["home page", "home"],
])("finds the icon for %s", (query, name) => {
  expect(searchIcons(query)[0]?.name).toBe(name);
});

test("gives the name to import", () => {
  expect(icons).toHaveProperty(searchIcons("three dots")[0]!.import);
});

test("finds nothing for a meaning no icon has", () => {
  expect(searchIcons("xylophone")).toEqual([]);
});
