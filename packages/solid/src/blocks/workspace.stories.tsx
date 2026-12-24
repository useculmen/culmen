import "@culmen/css/agent-status.css";
import "@culmen/css/checkpoint.css";
import "@culmen/css/diff-view.css";
import "@culmen/css/empty.css";
import "@culmen/css/file-changes.css";
import "@culmen/css/icon.css";
import "@culmen/css/plan.css";
import "@culmen/css/resizable.css";
import "@culmen/css/tabs.css";
import "@culmen/css/terminal-output.css";
import "@culmen/css/tree.css";
import { fileTypeIcon } from "@culmen/icons";
import {
  changedFiles,
  doneOutput,
  doneSteps,
  files,
  patches,
  planTitle,
  workingOutput,
  workingSteps,
} from "@culmen/conformance/samples/workspace";
import type { JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Checkpoint } from "../checkpoint/checkpoint.tsx";
import { DiffView } from "../diff-view/diff-view.tsx";
import { Empty } from "../empty/empty.tsx";
import { FileChanges } from "../file-changes/file-changes.tsx";
import { Icon } from "../icon/icon.tsx";
import { Plan } from "../plan/plan.tsx";
import { Resizable } from "../resizable/resizable.tsx";
import { Tabs } from "../tabs/tabs.tsx";
import { TerminalOutput } from "../terminal-output/terminal-output.tsx";
import { Tree, type TreeItemData } from "../tree/tree.tsx";
import { createNarrow } from "../story-support/narrow.ts";

const fileLabel = (item: TreeItemData) => (
  <span style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
    {item.children === undefined && <Icon icon={fileTypeIcon(item.value)} decorative />}
    {item.label}
  </span>
);

const rule = "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)";

const pane = { display: "grid", "align-content": "start", gap: "1rem", padding: "1rem" };

const tabPanel = { "min-block-size": 0, overflow: "auto" } as const;

const paneTitle = (text: string) => (
  <h2 style={{ margin: 0, "font-size": "var(--culmen-font-size-300)" }}>{text}</h2>
);

function Workspace(props: {
  status: JSX.Element;
  terminal: JSX.Element;
  plan: JSX.Element;
  checkpoint: JSX.Element;
}) {
  const narrow = createNarrow("48rem");
  const [chosen, setChosen] = createSignal("src/retry.ts");
  const [view, setView] = createSignal("agent");
  const choose = (path: string) => {
    setChosen(path);
    setView("changes");
  };
  const project = () => (
    <div style={pane}>
      {paneTitle("Files")}
      <Tree.Root
        aria-label="Project files"
        items={files}
        defaultExpanded={["src", "docs"]}
        value={chosen()}
        onAction={(path) => {
          if (path.includes(".")) choose(path);
        }}
        renderLabel={fileLabel}
      />
    </div>
  );
  const changes = () => (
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
  );
  const terminal = () => <div style={pane}>{props.terminal}</div>;
  const agent = () => (
    <div style={pane}>
      {props.plan}
      <FileChanges files={changedFiles} onSelect={({ path }) => choose(path)} />
      {props.checkpoint}
    </div>
  );
  return (
    <div
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr)",
        "grid-template-columns": "minmax(0, 1fr)",
        "block-size": "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          gap: "0.25rem 1rem",
          "align-items": "center",
          "justify-content": "space-between",
          padding: "0.75rem 1rem",
          "border-block-end": rule,
        }}
      >
        <h1 style={{ margin: 0, "font-size": "var(--culmen-font-size-400)" }}>upload-service</h1>
        {props.status}
      </header>
      <Show
        when={narrow()}
        fallback={
          <Resizable.Root>
            <Resizable.Panel defaultSize={20} minSize={14} collapsible>
              {project()}
            </Resizable.Panel>
            <Resizable.Handle aria-label="Resize files" />
            <Resizable.Panel>
              <Resizable.Root orientation="vertical">
                <Resizable.Panel defaultSize={58}>{changes()}</Resizable.Panel>
                <Resizable.Handle aria-label="Resize terminal" />
                <Resizable.Panel>{terminal()}</Resizable.Panel>
              </Resizable.Root>
            </Resizable.Panel>
            <Resizable.Handle aria-label="Resize agent" />
            <Resizable.Panel defaultSize={30} minSize={22}>
              {agent()}
            </Resizable.Panel>
          </Resizable.Root>
        }
      >
        <Tabs.Root
          value={view()}
          onValueChange={(next) => next !== null && setView(next)}
          style={{ "min-block-size": 0, gap: 0 }}
        >
          <Tabs.List aria-label="Workspace">
            <Tabs.Tab value="agent">Agent</Tabs.Tab>
            <Tabs.Tab value="changes">Changes</Tabs.Tab>
            <Tabs.Tab value="files">Files</Tabs.Tab>
            <Tabs.Tab value="terminal">Terminal</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="agent" style={tabPanel}>
            {agent()}
          </Tabs.Panel>
          <Tabs.Panel value="changes" style={tabPanel}>
            {changes()}
          </Tabs.Panel>
          <Tabs.Panel value="files" style={tabPanel}>
            {project()}
          </Tabs.Panel>
          <Tabs.Panel value="terminal" style={tabPanel}>
            {terminal()}
          </Tabs.Panel>
        </Tabs.Root>
      </Show>
    </div>
  );
}

const meta = {
  title: "Blocks/Coding agent workspace",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WorkspaceWorking: Story = {
  parameters: { phoneHeight: 896 },
  render: () => (
    <Workspace
      status={<AgentStatus status="running" label="Running the test suite" />}
      terminal={<TerminalOutput command="pnpm test" status="running" output={workingOutput} />}
      plan={<Plan title={planTitle} steps={workingSteps} />}
      checkpoint={<Checkpoint label="Before the fix" time="10:42" disabled onRestore={() => {}} />}
    />
  ),
};

export const WorkspaceReadyForReview: Story = {
  render: () => (
    <Workspace
      status={<AgentStatus status="done" />}
      terminal={<TerminalOutput command="pnpm test" output={doneOutput} />}
      plan={<Plan title={planTitle} steps={doneSteps} />}
      checkpoint={<Checkpoint label="Before the fix" time="10:42" onRestore={() => {}} />}
    />
  ),
};
