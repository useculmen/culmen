import "@culmen/css/diff-view.css";
import { diffHunks } from "@culmen/core";
import { createStagedChanges, type StagedChange } from "@culmen/core/engines/operate";
import spec from "@culmen/core/specs/diff-view";
import { useEffect, useState } from "react";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DiffView } from "./diff-view.tsx";
import type { DiffViewProps } from "./types.ts";

const meta = {
  title: "Components/Data display/DiffView",
  component: DiffView,
  parameters: { spec },
  args: {
    fileName: "src/retry.ts",
    patch: `@@ -10,6 +10,9 @@ import { wait } from "./wait.ts";
 export async function retry(run, attempts = 3) {
   for (let attempt = 0; attempt < attempts; attempt++) {
-    await run();
+    const result = await run();
+    if (result.ok) return result;
+    await wait(2 ** attempt * 100);
   }
+  throw new Error("The request failed after every attempt.");
 }
`,
  },
  render: (args) => (
    <div style={{ inlineSize: "24rem" }}>
      <DiffView {...args} />
    </div>
  ),
} satisfies Meta<typeof DiffView>;

export default meta;

type Story = StoryObj<typeof meta>;

const wide = {
  parameters: { screenshot: { width: 1000, height: 700 } },
  render: (args) => (
    <div style={{ inlineSize: "min(100vw - 2rem, 60rem)" }}>
      <DiffView {...args} />
    </div>
  ),
} satisfies Story;

export const Playground: Story = {};

export const TwoHunks: Story = {
  args: {
    fileName: "package.json",
    patch: `@@ -3,3 +3,3 @@
   "name": "upload-service",
-  "version": "1.4.0",
+  "version": "1.4.1",
   "type": "module",
@@ -21,2 +21,3 @@
     "test": "vitest run",
+    "check": "tsc && vitest run",
     "build": "tsdown"
`,
  },
};

export const ChangedWords: Story = {
  args: {
    words: true,
    patch: `@@ -4,9 +4,9 @@ export interface UploadOptions {
 /**
- * Waits one second between attempts.
+ * Waits longer after each attempt.
  */
-const delay = (attempt: number) => 1000;
+const delay = (attempt: number) => 2 ** attempt * 100;
 
-export const upload = async (file: File, limit = 3) => {
-  log("Uploading", file.name);
+export const upload = async (file: File, attempts = 3) => {
+  log("Uploading in parts", file.name);
   return send(file);
 };
`,
  },
};

const uploadPatch = `@@ -3,4 +3,4 @@ export async function upload(files) {
   const limit = 3;
-  const wait = 100;
+  const wait = 250;
   const failed = [];
   log("Uploading", files.length);
@@ -18,3 +18,4 @@ export async function upload(files) {
   for (const file of files) {
+    if (file.size === 0) continue;
     await send(file, { limit, wait });
   }
@@ -31,3 +32,3 @@ export async function upload(files) {
   log("Done");
-  return failed;
+  return { failed, sent: files.length - failed.length };
 }
@@ -40,3 +41,2 @@ export async function send(file) {
   const form = new FormData();
-  console.log(form);
   form.append("file", file);
@@ -52,2 +52,3 @@ export async function send(file) {
   const answer = await post(form);
+  if (answer.status === 429) await pause(answer);
   return answer.ok;
`;

const labels = [
  "Wait longer between attempts",
  "Skip empty files",
  "Report how many files were sent",
  "Remove a log",
  "Pause when the server is busy",
];

const proposed = diffHunks(uploadPatch).map(({ key, before, after }, index) => ({
  target: "src/upload.ts",
  key,
  label: labels[index]!,
  before,
  after,
  by: { kind: "agent", id: "planner" } as const,
}));

const states: Partial<StagedChange>[] = [
  {},
  { status: "kept", applied: true },
  { status: "undone" },
  { saving: true },
  { problem: { status: "conflict", current: "" } },
];

const KeepingOrUndoing = (args: DiffViewProps) => {
  const [staged] = useState(() => {
    const created = createStagedChanges({
      write: async (writes) => writes.map(() => ({ status: "saved" })),
    });
    created.stage(proposed);
    return created;
  });
  const [changes, setChanges] = useState(() => staged.changes());
  useEffect(() => staged.subscribe(() => setChanges(staged.changes())), [staged]);
  return (
    <div style={{ inlineSize: "24rem" }}>
      <DiffView
        {...args}
        changes={changes}
        onKeep={(ids) => void staged.keep(ids)}
        onUndo={(ids) => void staged.undo(ids)}
      />
    </div>
  );
};

export const KeepOrUndo: Story = {
  args: { fileName: "src/upload.ts", patch: uploadPatch, words: true },
  render: (args) => <KeepingOrUndoing {...args} />,
};

export const ChangeStates: Story = {
  ...wide,
  parameters: { screenshot: { width: 1024, height: 900 } },
  args: {
    ...KeepOrUndo.args,
    layout: "split",
    changes: proposed.map((change, index) => ({
      ...change,
      id: `change-${index + 1}`,
      at: 0,
      status: "open",
      applied: false,
      covered: false,
      saving: false,
      ...states[index],
    })),
    onKeep: fn(),
    onUndo: fn(),
  },
};

const steps = Array.from({ length: 48 }, (_, index) =>
  index % 8 === 0 ? `// Step ${index / 8 + 1}` : `run("task ${index + 1}", options);`,
);

const stepsBefore = steps.join("\n");

export const FoldedLines: Story = {
  args: {
    fileName: "src/steps.ts",
    oldText: stepsBefore,
    fold: true,
    patch: [
      "@@ -8,20 +8,20 @@",
      ` ${steps[7]}`,
      ...steps.slice(8, 10).map((line) => ` ${line}`),
      `-${steps[10]}`,
      '+run("task 11", { ...options, attempts: 5 });',
      ...steps.slice(11, 24).map((line) => ` ${line}`),
      `-${steps[24]}`,
      "+// Clean up",
      ...steps.slice(25, 27).map((line) => ` ${line}`),
    ].join("\n"),
  },
};

export const SideBySide: Story = {
  ...wide,
  args: { ...ChangedWords.args, layout: "split" },
};
