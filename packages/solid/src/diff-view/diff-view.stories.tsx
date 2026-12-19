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
