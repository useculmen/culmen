import "@culmen/css/artifact-panel.css";
import "@culmen/css/code-block.css";
import "@culmen/css/diff-view.css";
import "@culmen/css/drawer.css";
import "@culmen/css/file-viewer.css";
import "@culmen/css/markdown.css";
import "@culmen/css/resizable.css";
import { csvFixture, htmlFixture, pdfFixture } from "@culmen/conformance/file-fixtures";
import spec from "@culmen/core/specs/artifact-panel";
import type { ArtifactRow, ArtifactShown } from "@culmen/core";
import { copyIcon, downloadIcon, externalLinkIcon } from "@culmen/icons";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Match, Show, Switch } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { DiffView } from "../diff-view/diff-view.tsx";
import { Drawer } from "../drawer/drawer.tsx";
import { FileViewer } from "../file-viewer/file-viewer.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { Resizable } from "../resizable/resizable.tsx";
import { ArtifactPanel } from "./artifact-panel.tsx";

const notes: Record<number, string> = {
  1: "# Release notes\n\nUploads are more reliable.",
  2: "# Release notes for 2.4\n\n- Uploads stop retrying after three attempts.\n- The sidebar keeps focus when it collapses.",
  3: "# Release notes for 2.4\n\n- Uploads stop retrying after three attempts and say why.\n- The sidebar keeps focus when it collapses.\n- Toasts are announced to screen readers.\n\n## Upgrade\n\nNo change is needed in your app. Files that failed in 2.3 start again by themselves.",
};

const retry: Record<number, string> = {
  1: `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    await run();
  }
}
`,
  2: `export async function retry(run, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await run();
    if (result.ok) return result;
    await wait(2 ** attempt * 100);
  }
  throw new Error("The request failed after every attempt.");
}
`,
};

const patch = `@@ -1,5 +1,8 @@
 export async function retry(run, attempts = 3) {
   for (let attempt = 0; attempt < attempts; attempt++) {
-    await run();
+    const result = await run();
+    if (result.ok) return result;
+    await wait(2 ** attempt * 100);
   }
+  throw new Error("The request failed after every attempt.");
 }
`;

const documentViews = [
  { value: "preview", label: "Preview" },
  { value: "source", label: "Source" },
];

const codeViews = [
  { value: "code", label: "Code" },
  { value: "changes", label: "Changes" },
];

const artifacts = [
  {
    id: "notes",
    title: "Release notes for 2.4",
    kind: "document",
    versions: [
      { version: 1, note: "First draft" },
      { version: 2, note: "Adds the fixes" },
      { version: 3, note: "Adds the upgrade steps" },
    ],
    views: documentViews,
  },
  {
    id: "retry",
    title: "retry.ts",
    kind: "code",
    versions: [
      { version: 1, note: "First draft" },
      { version: 2, note: "Waits between attempts" },
    ],
    views: codeViews,
  },
  {
    id: "chart",
    title: "Failed uploads per day",
    kind: "image",
    versions: [{ version: 1 }],
  },
] as const satisfies readonly ArtifactRow[];

const [releaseNotes, retryHelper, chart] = artifacts;

const actions = [
  { value: "copy", label: "Copy", icon: copyIcon },
  { value: "download", label: "Download", icon: downloadIcon },
  { value: "open", label: "Open in a new tab", icon: externalLinkIcon },
];

const render = ({ id, version, view }: ArtifactShown): JSX.Element => (
  <Switch>
    <Match when={id === "notes" && view === "source"}>
      <CodeBlock language="md" code={notes[version!]!} wrap />
    </Match>
    <Match when={id === "notes"}>
      <Markdown>{notes[version!]!}</Markdown>
    </Match>
    <Match when={id === "retry" && view === "changes"}>
      <DiffView fileName="retry.ts" patch={version === 2 ? patch : ""} />
    </Match>
    <Match when={id === "retry"}>
      <CodeBlock language="ts" code={retry[version!]!} />
    </Match>
    <Match when={id === "chart"}>
      <svg viewBox="0 0 320 120" role="img" aria-label="Failed uploads fall from 48 to 6 in a week">
        <polyline
          points="8,16 58,24 108,20 158,56 208,84 258,100 312,104"
          fill="none"
          stroke="var(--culmen-color-chart-1)"
          stroke-width="3"
        />
      </svg>
    </Match>
  </Switch>
);

const border = "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)";

const Frame = (props: { size?: string; children: JSX.Element }) => (
  <div
    style={{
      "inline-size": props.size ?? "min(40rem, calc(100vw - 2rem))",
      "block-size": "26rem",
      "box-sizing": "border-box",
      border,
      "border-radius": "var(--culmen-radius-control)",
      overflow: "hidden",
    }}
  >
    {props.children}
  </div>
);

const wide = { screenshot: { width: 720, height: 480 } };

const meta = {
  title: "Components/Agents/ArtifactPanel",
  component: ArtifactPanel,
  parameters: { spec, ...wide },
  args: { items: artifacts, actions, children: render },
  render: (args) => (
    <Frame>
      <ArtifactPanel {...args} />
    </Frame>
  ),
} satisfies Meta<typeof ArtifactPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OlderVersion: Story = {
  parameters: { phoneHeight: 480 },
  args: { defaultVersion: 2 },
};

export const NewestVersion: Story = {};

export const CodeViews: Story = { args: { defaultValue: "retry", defaultView: "changes" } };

export const OneArtifact: Story = { args: { items: [chart] } };

const files = [
  { name: "report.html", kind: "page", text: htmlFixture },
  { name: "uploads.csv", kind: "Table", text: csvFixture },
  { name: "report.pdf", kind: "document", src: pdfFixture() },
];

export const Files: Story = {
  args: {
    items: files.map(({ name, kind, text }) => ({
      id: name,
      title: name,
      kind,
      versions: [{ version: 1 }],
      ...(text && { views: documentViews }),
    })),
    children: (shown) => {
      const { name, text, src } = files.find((file) => file.name === shown.id)!;
      return <FileViewer fileName={name} text={text} src={src} view={shown.view} />;
    },
  },
};

export const StillWriting: Story = {
  args: {
    items: [
      { ...releaseNotes, versions: [{ version: 1 }, { version: 2, status: "running" }] },
      retryHelper,
    ],
    children: () => (
      <Markdown streaming>{"# Release notes for 2.4\n\n- Uploads stop retry"}</Markdown>
    ),
  },
};

export const Failed: Story = {
  args: {
    items: [{ ...releaseNotes, versions: [{ version: 1 }, { version: 2, status: "failed" }] }],
    children: () => <Markdown>{"# Release notes for 2.4\n\n- Uploads stop retry"}</Markdown>,
  },
};

export const Empty: Story = { args: { items: [] } };

export const ManyLongTitles: Story = {
  args: {
    items: Array.from({ length: 24 }, (_, index) => ({
      id: String(index),
      title: `Migration plan for packages/upload/src/resumable-multipart-upload-controller.ts and everything that calls it, part ${index + 1}`,
      kind: "document",
      versions: [{ version: 1 }],
    })),
    children: () => <Markdown>Move the callers first, then delete the old controller.</Markdown>,
  },
};

const longNotes = (version: number) =>
  Array.from(
    { length: 24 },
    (_, index) => `${index + 1}. Step ${index + 1} of the plan, as written in version ${version}.`,
  ).join("\n");

export const NewVersionWhileReading: Story = {
  parameters: { spec, screenshot: { width: 720, height: 640 } },
  render: () => {
    const [count, setCount] = createSignal(2);
    const items = createMemo((): ArtifactRow[] => [
      {
        id: "plan",
        title: "Rollout plan",
        kind: "document",
        versions: Array.from({ length: count() }, (_, index) => ({ version: index + 1 })),
      },
    ]);
    return (
      <div style={{ display: "grid", gap: "0.75rem", "justify-items": "start" }}>
        <Button variant="outline" size="sm" onClick={() => setCount((now) => now + 1)}>
          Let the agent write a version
        </Button>
        <Frame>
          <ArtifactPanel items={items()}>
            {({ version }) => <Markdown>{longNotes(version!)}</Markdown>}
          </ArtifactPanel>
        </Frame>
      </div>
    );
  },
};

export const BesideAConversation: Story = {
  parameters: { spec, screenshot: { width: 1000, height: 480 } },
  render: (args) => {
    const [open, setOpen] = createSignal(true);
    return (
      <Frame size="60rem">
        <Resizable.Root>
          <Resizable.Panel defaultSize={40} minSize={25}>
            <div
              style={{
                display: "grid",
                gap: "0.75rem",
                padding: "1rem",
                "justify-items": "start",
                color: "var(--culmen-color-fg-default)",
              }}
            >
              <Markdown>
                I wrote the release notes and a retry helper. Open them to read or copy them.
              </Markdown>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Open the artifacts
              </Button>
            </div>
          </Resizable.Panel>
          <Show when={open()}>
            <Resizable.Handle aria-label="Resize the artifacts" />
            <Resizable.Panel minSize={30}>
              <ArtifactPanel {...args} open={open()} onOpenChange={setOpen} />
            </Resizable.Panel>
          </Show>
        </Resizable.Root>
      </Frame>
    );
  },
};

export const InADrawer: Story = {
  parameters: { spec, screenshot: { width: 414, height: 480 } },
  render: (args) => {
    const [open, setOpen] = createSignal(false);
    return (
      <Drawer.Root open={open()} onOpenChange={setOpen} side="bottom">
        <Drawer.Trigger variant="outline">Open the artifacts</Drawer.Trigger>
        <Drawer.Content aria-label="Artifacts" style={{ "block-size": "85dvb", padding: "0" }}>
          <ArtifactPanel {...args} onOpenChange={setOpen} />
        </Drawer.Content>
      </Drawer.Root>
    );
  },
};
