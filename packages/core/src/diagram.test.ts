import { expect, it } from "vitest";
import { diagramName } from "./diagram.ts";

it.each([
  ["flowchart LR\n  accTitle: Two steps\n  title Other", "Two steps"],
  ["---\ntitle: Sign in\n---\nsequenceDiagram", "Sign in"],
  ["pie title Pets\n  Cats: 3", "Pets"],
  ["pie showData title Pets\n  Cats: 3", "Pets"],
  ["gantt\n  title Launch plan", "Launch plan"],
  ["flowchart LR\n  titled --> B", undefined],
])("names %j", (source, name) => {
  expect(diagramName(source)).toBe(name);
});

it.each(["", "title", "accTitle", "pie title"])(
  "reads %j before many blank lines in good time",
  (start) => {
    const before = performance.now();
    expect(diagramName(start + "\n".repeat(50_000))).toBeUndefined();
    expect(performance.now() - before).toBeLessThan(1000);
  },
);
