import { basename } from "node:path";
import { blocks, categories } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { find, inFramework, loadCatalog } from "./catalog.ts";
import { llmsTxt, outline, page, related, sectionNames } from "./docs.ts";

const catalog = await loadCatalog();

const solidEntries = import.meta.glob<string>("../../solid/src/*/index.ts", {
  eager: true,
  query: "?raw",
  import: "default",
});

const blockStories = Object.entries(
  import.meta.glob<string>("../../solid/src/blocks/*.stories.tsx", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
).map(([file, source]) => [basename(file, ".stories.tsx"), source] as const);

const reactEntries = import.meta.glob<string>("../../react/src/*/index.ts", {
  eager: true,
  query: "?raw",
  import: "default",
});

describe("generated docs for React", () => {
  const entries = inFramework(catalog, "react");

  test("cover every component that React has", () => {
    const ids = Object.keys(reactEntries).map((file) => basename(file.replace("/index.ts", "")));
    expect(entries.map(({ id }) => id)).toEqual(
      catalog.map(({ id }) => id).filter((id) => ids.includes(id)),
    );
    const index = llmsTxt(catalog, "../skill/SKILL.md", "react");
    expect(index.match(/\(components\/[a-z0-9-]+\.md\)/g)).toHaveLength(entries.length);
  });

  test("show React's own example and exports, and nothing of Solid", () => {
    for (const entry of entries) {
      const usage = page(catalog, entry, ["usage"], "react");
      expect(usage).toContain(` from "@culmen/react/${entry.id}";`);
      expect(usage).not.toMatch(/@culmen\/solid|solid-js| from "\./);
      expect(usage).toMatch(/^```tsx\n"use client";\n\nimport "@culmen\/tokens\/theme.css";$/m);
      const source = reactEntries[`../../react/src/${entry.id}/index.ts`]!;
      for (const name of entry.spec.exports ?? [entry.spec.name])
        expect(source).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });
});

describe("generated docs", () => {
  test("load every spec in @culmen/core", () => {
    expect(catalog.length).toBeGreaterThan(70);
    expect(catalog.every((entry) => entry.spec.name.length > 0)).toBe(true);
  });

  test("give every component a page with every section its spec fills", () => {
    for (const entry of catalog) {
      const markdown = page(catalog, entry);
      expect(markdown.match(/^## /gm)).toHaveLength(
        sectionNames.length -
          (entry.spec.data ? 0 : 1) -
          (entry.spec.actions ? 0 : 1) -
          (entry.spec.spoken ? 0 : 1) -
          (entry.spec.references ? 0 : 1),
      );
      expect(markdown).toContain(`@culmen/solid/${entry.id}`);
    }
  });

  test("show an example that imports from the published packages", () => {
    for (const entry of catalog) {
      const usage = page(catalog, entry, ["usage"]);
      expect(usage).toContain("export function Example() {");
      expect(usage).toContain(`import "@culmen/css/${entry.id}.css";`);
      expect(usage).toContain(` from "@culmen/solid/${entry.id}";`);
      expect(usage).not.toMatch(/ from "\./);
      for (const [, names, id] of usage.matchAll(
        /^import \{([^}]+)\} from "@culmen\/solid\/(.+)";$/gm,
      ))
        for (const name of names!.match(/\w+/g)!.filter((word) => word !== "type"))
          expect(solidEntries[`../../solid/src/${id}/index.ts`]).toMatch(
            new RegExp(`\\b${name}\\b`),
          );
    }
  });

  test("name only exports that the Solid entry has", () => {
    for (const entry of catalog) {
      const values = solidEntries[`../../solid/src/${entry.id}/index.ts`]!.replaceAll(
        /export type \{[^}]*\}/g,
        "",
      );
      for (const name of entry.spec.exports ?? [entry.spec.name])
        expect(values).toMatch(new RegExp(`\\b${name}\\b`));
    }
  });

  test("name the three props of each piece of state a spec lists", () => {
    const markdown = page(catalog, find(catalog, "Tabs")!, ["state"]);
    expect(markdown).toContain(
      "| `value` | `defaultValue` | `onValueChange` | `string \\| null` |",
    );
  });

  test("show the markup that works without a script, and only where there is one", () => {
    const { markup } = find(catalog, "Dialog")!.spec;
    const usage = (name: string) => page(catalog, find(catalog, name)!, ["usage"], "solid");
    expect(usage("Dialog")).toContain(markup.withoutScript);
    expect(usage("Menu")).not.toContain("without a script");
  });

  test("say where the props are when none changes the look", () => {
    expect(page(catalog, find(catalog, "Pagination")!, ["props"])).toContain(
      "What it takes is under Data and State.",
    );
    expect(page(catalog, find(catalog, "AlertDialog")!, ["props"])).toContain(
      "What it takes is under State.",
    );
  });

  test("describe the data and the actions a spec lists", () => {
    const select = find(catalog, "Select")!;
    expect(page(catalog, select, ["data"])).toContain(
      "| `items` | `a list of { value, label, disabled?, keywords?, group? } or strings` | yes |",
    );
    const alone = "reaches only the app";
    expect(page(catalog, select, ["data"])).not.toContain(alone);
    const needsApp = { ...select, spec: { ...select.spec, needsApp: true } } as const;
    expect(page(catalog, needsApp, ["data"])).toContain(alone);
    const actions = {
      choose: {
        summary: "Chooses an item",
        inputs: { value: { type: "string", required: true, holds: "The item's value" } },
        effect: "change",
      },
    } as const;
    expect(page(catalog, { ...select, spec: { ...select.spec, actions } }, ["actions"])).toContain(
      "### choose\n\nChooses an item. Effect: change.\n\n| Input |",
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
    expect(headings).toEqual([
      ...Object.values(categories).map(({ label }) => `## ${label}`),
      "## Blocks",
    ]);
  });

  test("describe every blocks story file and no other block", () => {
    expect(Object.keys(blocks).toSorted()).toEqual(blockStories.map(([id]) => id).toSorted());
  });

  test.each(blockStories)("describe the %s block as its stories render it", (id, source) => {
    const block = blocks[id as keyof typeof blocks];
    const imported = new Set(
      Array.from(source.matchAll(/from "\.\.\/([a-z0-9-]+)\//g), ([, folder]) => folder),
    );
    expect(source).toContain(`title: "Blocks/${block.name}"`);
    expect(block.components.toSorted()).toEqual(
      catalog.map((entry) => entry.id).filter((entry) => imported.has(entry)),
    );
  });

  test("list each block in llms.txt with its components and Storybook path", () => {
    const index = llmsTxt(catalog);
    for (const block of Object.values(blocks)) {
      expect(index.split(`\n- ${block.name}: ${block.summary} Composes `)).toHaveLength(2);
    }
    expect(index).toContain(
      "Composes AgentStatus, ApprovalRequest, Button, Conversation, Markdown, Message, MessageActions, MessageVersions, PromptEditor, Reasoning, Sources, Suggestions, TextArea, ToolCall. Storybook: `?path=/docs/blocks-agent-chat--docs`.",
    );
    expect(index).toContain("Storybook: `?path=/docs/blocks-agent-workspace--docs`.");
  });

  test("name the category on a component's page", () => {
    expect(page(catalog, find(catalog, "TextField")!, ["overview"])).toContain("Forms category, ");
  });

  test("say which version a component arrived in, and for React not before React's first", () => {
    const button = find(catalog, "Button")!;
    const pageHeader = find(catalog, "PageHeader")!;
    const since = (entry: typeof button, framework: "solid" | "react") => [
      outline(catalog, entry, framework).since,
      /since version ([\d.]+)\.\n/.exec(page(catalog, entry, ["overview"], framework))?.[1],
    ];
    expect(since(button, "solid")).toEqual(["0.1", "0.1"]);
    expect(since(button, "react")).toEqual(["0.6", "0.6"]);
    expect(since(pageHeader, "react")).toEqual(["0.7", "0.7"]);
  });

  test("keep finer behavior on the page and out of the index", () => {
    const toast = find(catalog, "Toast")!;
    const [point] = toast.spec.behavior!;
    expect(page(catalog, toast, ["overview"])).toContain(`### Behavior\n\n- ${point}`);
    expect(llmsTxt(catalog)).not.toContain(point);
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
