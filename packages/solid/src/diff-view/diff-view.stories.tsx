import "@culmen/css/diff-view.css";
import spec from "@culmen/core/specs/diff-view";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { DiffView } from "./diff-view.tsx";

const meta = {
  title: "Agentic/DiffView",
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
    <div style={{ "inline-size": "24rem" }}>
      <DiffView {...args} />
    </div>
  ),
} satisfies Meta<typeof DiffView>;

export default meta;

type Story = StoryObj<typeof meta>;

const wide = {
  parameters: { screenshot: { width: 1000, height: 700 } },
  render: (args) => (
    <div style={{ "inline-size": "min(100vw - 2rem, 60rem)" }}>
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
