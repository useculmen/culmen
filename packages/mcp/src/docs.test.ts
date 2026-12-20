import { categories } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { find, loadCatalog } from "./catalog.ts";
import { llmsTxt, page, related, sectionNames } from "./docs.ts";

const catalog = await loadCatalog();

describe("generated docs", () => {
  test("load every spec in @culmen/core", () => {
    expect(catalog.length).toBeGreaterThan(70);
    expect(catalog.every((entry) => entry.spec.name.length > 0)).toBe(true);
  });

  test("give every component a page with every section", () => {
    for (const entry of catalog) {
      const markdown = page(catalog, entry);
      expect(markdown.match(/^## /gm)).toHaveLength(sectionNames.length);
      expect(markdown).toContain(`@culmen/solid/${entry.id}`);
    }
  });

  test("name the three props of each piece of state a spec lists", () => {
    const markdown = page(catalog, find(catalog, "Tabs")!, ["state"]);
    expect(markdown).toContain(
      "| `value` | `defaultValue` | `onValueChange` | `string \\| null` |",
    );
  });

  test("list every component once in llms.txt", () => {
    const index = llmsTxt(catalog);
    for (const entry of catalog) {
      expect(index.split(`(components/${entry.id}.md)`)).toHaveLength(2);
    }
  });

  test("head llms.txt sections with the categories in order", () => {
    const headings = llmsTxt(catalog).match(/^## .+$/gm);
    expect(headings).toEqual(Object.values(categories).map(({ label }) => `## ${label}`));
  });

  test("name the category on a component's page", () => {
    expect(page(catalog, find(catalog, "TextField")!, ["overview"])).toContain("Forms category, ");
  });

  test("point the index at the skill path it is given", () => {
    expect(llmsTxt(catalog, "../skills/culmen/SKILL.md")).toContain(
      "The skill at ../skills/culmen/SKILL.md gives",
    );
    expect(llmsTxt(catalog)).toContain("The skill at skill/SKILL.md gives");
  });

  test("relate a component to the ones its spec sends the reader to", () => {
    const names = related(catalog, find(catalog, "Dialog")!).map((entry) => entry.spec.name);
    expect(names).toEqual(expect.arrayContaining(["AlertDialog", "Popover", "Toast"]));
  });
});
