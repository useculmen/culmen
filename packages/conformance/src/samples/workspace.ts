import { parseDiff, type FileChange, type PlanStep } from "@culmen/core";

export interface FileNode {
  value: string;
  label: string;
  children?: FileNode[];
}

const file = (path: string): FileNode => ({
  value: path,
  label: path.slice(path.lastIndexOf("/") + 1),
});

export const files: FileNode[] = [
  {
    value: "src",
    label: "src",
    children: [file("src/retry.ts"), file("src/retry.test.ts"), file("src/upload.ts")],
  },
  { value: "docs", label: "docs", children: [file("docs/retries.md")] },
  file("package.json"),
  file("README.md"),
];

export const patches: Record<string, { status: FileChange["status"]; patch: string }> = {
  "src/retry.ts": {
    status: "modified",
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
  "src/retry.test.ts": {
    status: "added",
    patch: `@@ -0,0 +1,9 @@
+import { expect, test } from "vitest";
+import { retry } from "./retry.ts";
+
+test("stops after the first answer that is ok", async () => {
+  const answers = [{ ok: false }, { ok: true }, { ok: true }];
+  let calls = 0;
+  await retry(async () => answers[calls++]);
+  expect(calls).toBe(2);
+});
`,
  },
  "docs/retries.md": {
    status: "modified",
    patch: `@@ -4,4 +4,4 @@ # Retries
 
-Each upload is tried three times without a pause.
+Each upload is tried three times, with a longer pause each time.
 
-A failed upload is dropped.
+An upload that fails every time throws an error.
`,
  },
};

export const changedFiles = Object.entries(patches).map(([path, { status, patch }]): FileChange => {
  const { additions, deletions } = parseDiff(patch);
  return { path, status, additions, deletions };
});

const escape = String.fromCharCode(27);
const paint = (codes: string, text: string) => `${escape}[${codes}m${text}${escape}[0m`;

export const planTitle = "Fix the flaky upload test";

export const workingSteps: readonly PlanStep[] = [
  { label: "Reproduce the failure", status: "done" },
  { label: "Find the race in the retry loop", status: "done" },
  { label: "Write the fix", status: "done" },
  { label: "Run the full suite", status: "running" },
];

export const doneSteps: readonly PlanStep[] = [
  { label: "Reproduce the failure", status: "done" },
  { label: "Find the race in the retry loop", status: "done" },
  { label: "Write the fix", status: "done" },
  { label: "Run the full suite", status: "done" },
];

export const workingOutput = `${paint("1;32", "PASS")} src/retry.test.ts ${paint("2", "(41 ms)")}`;

export const doneOutput = [
  `${paint("1;32", "PASS")} src/retry.test.ts ${paint("2", "(41 ms)")}`,
  `${paint("1;32", "PASS")} src/upload.test.ts ${paint("2", "(212 ms)")}`,
  "",
  `Tests  ${paint("32", "128 passed")} (128)`,
].join("\n");
