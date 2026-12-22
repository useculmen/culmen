import "@culmen/css/agent-status.css";
import "@culmen/css/checkpoint.css";
import "@culmen/css/diff-view.css";
import "@culmen/css/empty.css";
import "@culmen/css/file-changes.css";
import "@culmen/css/file-icon.css";
import "@culmen/css/plan.css";
import "@culmen/css/resizable.css";
import "@culmen/css/terminal-output.css";
import "@culmen/css/tree.css";
import fileIconSprite from "@culmen/icons/files.svg?url";
import { parseDiff, type FileChange } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Checkpoint } from "../checkpoint/checkpoint.tsx";
import { DiffView } from "../diff-view/diff-view.tsx";
import { Empty } from "../empty/empty.tsx";
import { FileChanges } from "../file-changes/file-changes.tsx";
import { FileIcon, FileIconProvider } from "../file-icon/file-icon.tsx";
import { Plan } from "../plan/plan.tsx";
import { Resizable } from "../resizable/resizable.tsx";
import { TerminalOutput } from "../terminal-output/terminal-output.tsx";
import { Tree, type TreeItemData } from "../tree/tree.tsx";
import { withIcons } from "../story-support/icons.tsx";

const file = (path: string): TreeItemData => ({
  value: path,
  label: path.slice(path.lastIndexOf("/") + 1),
});

const fileLabel = (item: TreeItemData) => (
  <span style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
    {item.children === undefined && <FileIcon name={item.value} decorative />}
    {item.label}
  </span>
);

const files: TreeItemData[] = [
  {
    value: "src",
    label: "src",
    children: [file("src/retry.ts"), file("src/retry.test.ts"), file("src/upload.ts")],
  },
  { value: "docs", label: "docs", children: [file("docs/retries.md")] },
  file("package.json"),
  file("README.md"),
];

const patches: Record<string, { status: FileChange["status"]; patch: string }> = {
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

const changedFiles = Object.entries(patches).map(([path, { status, patch }]): FileChange => {
  const { additions, deletions } = parseDiff(patch);
  return { path, status, additions, deletions };
});

const escape = String.fromCharCode(27);
const paint = (codes: string, text: string) => `${escape}[${codes}m${text}${escape}[0m`;

const rule = "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)";

const pane = { display: "grid", "align-content": "start", gap: "1rem", padding: "1rem" };

const paneTitle = (text: string) => (
  <h2 style={{ margin: 0, "font-size": "var(--culmen-font-size-300)" }}>{text}</h2>
);

function Workspace(props: {
  status: JSX.Element;
  terminal: JSX.Element;
  plan: JSX.Element;
  checkpoint: JSX.Element;
}) {
  const [chosen, choose] = createSignal("src/retry.ts");
  return (
    <FileIconProvider sprite={fileIconSprite}>
      <div
        style={{
          display: "grid",
          "grid-template-rows": "auto 1fr",
          "inline-size": "76rem",
          "block-size": "44rem",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
          "font-family": "var(--culmen-font-family-text)",
        }}
      >
        <header
          style={{
            display: "flex",
            "align-items": "center",
            "justify-content": "space-between",
            padding: "0.75rem 1rem",
            "border-block-end": rule,
          }}
        >
          <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-400)" }}>upload-service</h1>
          {props.status}
        </header>
        <Resizable.Root>
          <Resizable.Panel defaultSize={20} minSize={14} collapsible>
            <div style={pane}>
              {paneTitle("Files")}
              <Tree.Root
                aria-label="Project files"
                items={files}
                defaultExpanded={["src", "docs"]}
                value={chosen()}
                onValueChange={(path) => {
                  if (path !== null && path.includes(".")) choose(path);
                }}
                renderLabel={fileLabel}
              />
            </div>
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize files" />
          <Resizable.Panel>
            <Resizable.Root orientation="vertical">
              <Resizable.Panel defaultSize={58}>
                <div style={pane}>
                  <Show
                    when={patches[chosen()]}
                    fallback={
                      <Empty.Root>
                        <Empty.Title>{chosen()}</Empty.Title>
                        <Empty.Description>The agent did not change this file.</Empty.Description>
                      </Empty.Root>
                    }
                  >
                    {(changed) => <DiffView fileName={chosen()} patch={changed().patch} words />}
                  </Show>
                </div>
              </Resizable.Panel>
              <Resizable.Handle aria-label="Resize terminal" />
              <Resizable.Panel>
                <div style={pane}>{props.terminal}</div>
              </Resizable.Panel>
            </Resizable.Root>
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize agent" />
          <Resizable.Panel defaultSize={30} minSize={22}>
            <div style={pane}>
              {props.plan}
              <FileChanges files={changedFiles} onSelect={({ path }) => choose(path)} />
              {props.checkpoint}
            </div>
          </Resizable.Panel>
        </Resizable.Root>
      </div>
    </FileIconProvider>
  );
}

const meta = {
  title: "Blocks/Coding agent workspace",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WorkspaceWorking: Story = {
  render: () => (
    <Workspace
      status={<AgentStatus state="working" label="Running the test suite" />}
      terminal={
        <TerminalOutput
          command="pnpm test"
          status="running"
          output={`${paint("1;32", "PASS")} src/retry.test.ts ${paint("2", "(41 ms)")}`}
        />
      }
      plan={
        <Plan
          title="Fix the flaky upload test"
          steps={[
            { label: "Reproduce the failure", status: "done" },
            { label: "Find the race in the retry loop", status: "done" },
            { label: "Write the fix", status: "done" },
            { label: "Run the full suite", status: "active" },
          ]}
        />
      }
      checkpoint={<Checkpoint label="Before the fix" time="10:42" disabled onRestore={() => {}} />}
    />
  ),
};

export const WorkspaceReadyForReview: Story = {
  render: () => (
    <Workspace
      status={<AgentStatus state="done" />}
      terminal={
        <TerminalOutput
          command="pnpm test"
          output={[
            `${paint("1;32", "PASS")} src/retry.test.ts ${paint("2", "(41 ms)")}`,
            `${paint("1;32", "PASS")} src/upload.test.ts ${paint("2", "(212 ms)")}`,
            "",
            `Tests  ${paint("32", "128 passed")} (128)`,
          ].join("\n")}
        />
      }
      plan={
        <Plan
          title="Fix the flaky upload test"
          steps={[
            { label: "Reproduce the failure", status: "done" },
            { label: "Find the race in the retry loop", status: "done" },
            { label: "Write the fix", status: "done" },
            { label: "Run the full suite", status: "done" },
          ]}
        />
      }
      checkpoint={<Checkpoint label="Before the fix" time="10:42" onRestore={() => {}} />}
    />
  ),
};
