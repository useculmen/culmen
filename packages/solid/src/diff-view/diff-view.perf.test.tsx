import "@culmen/css/diff-view.css";
import "@culmen/tokens/theme.css";
import { diffHunks } from "@culmen/core";
import { createStagedChanges } from "@culmen/core/engines/operate";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vitest";
import { DiffView, type DiffViewProps } from "./diff-view.tsx";

const hunk = (index: number) => {
  const start = index * 40 + 1;
  return [
    `@@ -${start},6 +${start},7 @@ export function step${index}() {`,
    `   const options = { attempts: ${index}, wait: "short" };`,
    "   // Try again until the server answers.",
    `-  await upload(files[${index}], options);`,
    "-  return null;",
    `+  const result = await upload(files[${index}], options);`,
    "+  if (result.ok) return result;",
    `+  report("step ${index} failed", result.status);`,
    "   log(options);",
    " }",
  ].join("\n");
};

const patch = Array.from({ length: 300 }, (_, index) => hunk(index)).join("\n");

beforeAll(() => document.body.classList.add("culmen"));

afterEach(() => document.body.replaceChildren());

const measure = (props: Partial<DiffViewProps>) => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.inlineSize = "60rem";
  const start = performance.now();
  const stop = render(() => <DiffView patch={patch} fileName="src/steps.ts" {...props} />, host);
  flush();
  const script = performance.now() - start;
  host.getBoundingClientRect();
  const total = performance.now() - start;
  const nodes = host.querySelectorAll("*").length;
  stop();
  host.remove();
  return { script, total, nodes };
};

const changes = createStagedChanges({ write: async () => [] }).stage(
  diffHunks(patch).map(({ key, line, before, after }) => ({
    target: "src/steps.ts",
    key,
    label: `Change ${line}`,
    before,
    after,
    by: { kind: "agent", id: "a1" },
  })),
);

const cases: { name: string; props: Partial<DiffViewProps> }[] = [
  { name: "without colors", props: { highlight: null } },
  { name: "as it is by default", props: {} },
  { name: "with changed words marked", props: { words: true } },
  {
    name: "with 300 changes to keep or undo",
    props: { changes, onKeep: () => {}, onUndo: () => {} },
  },
  { name: "side by side with changed words", props: { layout: "split", words: true } },
];

test.for(cases)("shows a patch of 3,000 lines $name", async ({ props }, { annotate }) => {
  const runs = Array.from({ length: 8 }, () => measure(props)).slice(3);
  const middle = (key: "script" | "total") =>
    runs.map((run) => run[key]).toSorted((a, b) => a - b)[2]!;
  await annotate(
    `script ${middle("script").toFixed(0)} ms, with layout ${middle("total").toFixed(0)} ms, ${runs[0]!.nodes} elements`,
  );
  expect(middle("total")).toBeLessThan(2000);
});
