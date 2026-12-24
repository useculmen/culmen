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
import type { FileChange } from "@culmen/core";
import { fileTypeIcon } from "@culmen/icons";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Checkpoint } from "../checkpoint/checkpoint.tsx";
import { DiffView } from "../diff-view/diff-view.tsx";
import { Empty } from "../empty/index.ts";
import { FileChanges } from "../file-changes/file-changes.tsx";
import { Icon } from "../icon/icon.tsx";
import { Plan } from "../plan/plan.tsx";
import { Resizable } from "../resizable/index.ts";
import { Tabs } from "../tabs/index.ts";
import { TerminalOutput } from "../terminal-output/terminal-output.tsx";
import { Tree } from "../tree/index.ts";
import type { TreeItemData } from "../tree/types.ts";

const fileLabel = (item: TreeItemData) => (
  <span style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
    {item.children === undefined && <Icon icon={fileTypeIcon(item.value)} decorative />}
    {item.label}
  </span>
);

const expanded = ["src", "docs"];

const rule = "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)";

const pane = { display: "grid", alignContent: "start", gap: "1rem", padding: "1rem" };

const tabPanel = { minBlockSize: 0, overflow: "auto" } as const;

const paneTitle = (text: string) => (
  <h2 style={{ margin: 0, fontSize: "var(--culmen-font-size-300)" }}>{text}</h2>
);

const createWorkspace = () => {
  const listeners = new Set<() => void>();
  let state = { chosen: "src/retry.ts", view: "agent" };
  const set = (next: Partial<typeof state>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const choose = (path: string) => set({ chosen: path, view: "changes" });
  return {
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    openPath: (path: string) => {
      if (path.includes(".")) choose(path);
    },
    openFile: ({ path }: FileChange) => choose(path),
    show: (view: string | null) => {
      if (view !== null) set({ view });
    },
  };
};

type WorkspaceState = ReturnType<typeof createWorkspace>;

interface ViewProps {
  workspace: WorkspaceState;
}

function useWorkspace({ subscribe, state }: WorkspaceState, key: "chosen" | "view") {
  const snapshot = () => state()[key];
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

const narrowQuery = "(width < 48rem)";

const watchNarrow = (listener: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

const isNarrow = () => matchMedia(narrowQuery).matches;

const isNarrowOnServer = () => false;

function ProjectPane({ workspace }: ViewProps) {
  const chosen = useWorkspace(workspace, "chosen");
  return (
    <div style={pane}>
      {paneTitle("Files")}
      <Tree.Root
        aria-label="Project files"
        items={files}
        defaultExpanded={expanded}
        value={chosen}
        onAction={workspace.openPath}
        renderLabel={fileLabel}
      />
    </div>
  );
}

function ChangesPane({ workspace }: ViewProps) {
  const chosen = useWorkspace(workspace, "chosen");
  const changed = patches[chosen];
  return (
    <div style={pane}>
      {changed ? (
        <DiffView fileName={chosen} patch={changed.patch} words />
      ) : (
        <Empty.Root>
          <Empty.Title>{chosen}</Empty.Title>
          <Empty.Description>The agent did not change this file.</Empty.Description>
        </Empty.Root>
      )}
    </div>
  );
}

interface TabbedProps extends ViewProps {
  project: ReactNode;
  changes: ReactNode;
  terminal: ReactNode;
  agent: ReactNode;
}

function Tabbed({ workspace, project, changes, terminal, agent }: TabbedProps) {
  const view = useWorkspace(workspace, "view");
  return (
    <Tabs.Root value={view} onValueChange={workspace.show} style={{ minBlockSize: 0, gap: 0 }}>
      <Tabs.List aria-label="Workspace">
        <Tabs.Tab value="agent">Agent</Tabs.Tab>
        <Tabs.Tab value="changes">Changes</Tabs.Tab>
        <Tabs.Tab value="files">Files</Tabs.Tab>
        <Tabs.Tab value="terminal">Terminal</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="agent" style={tabPanel}>
        {agent}
      </Tabs.Panel>
      <Tabs.Panel value="changes" style={tabPanel}>
        {changes}
      </Tabs.Panel>
      <Tabs.Panel value="files" style={tabPanel}>
        {project}
      </Tabs.Panel>
      <Tabs.Panel value="terminal" style={tabPanel}>
        {terminal}
      </Tabs.Panel>
    </Tabs.Root>
  );
}

interface WorkspaceProps {
  status: ReactNode;
  terminal: ReactNode;
  plan: ReactNode;
  checkpoint: ReactNode;
}

function Workspace(props: WorkspaceProps) {
  const narrow = useSyncExternalStore(watchNarrow, isNarrow, isNarrowOnServer);
  const [workspace] = useState(createWorkspace);
  const project = <ProjectPane workspace={workspace} />;
  const changes = <ChangesPane workspace={workspace} />;
  const terminal = <div style={pane}>{props.terminal}</div>;
  const agent = (
    <div style={pane}>
      {props.plan}
      <FileChanges files={changedFiles} onSelect={workspace.openFile} />
      {props.checkpoint}
    </div>
  );
  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr)",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100dvh",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.25rem 1rem",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.75rem 1rem",
          borderBlockEnd: rule,
        }}
      >
        <h1 style={{ margin: 0, fontSize: "var(--culmen-font-size-400)" }}>upload-service</h1>
        {props.status}
      </header>
      {narrow ? (
        <Tabbed
          workspace={workspace}
          project={project}
          changes={changes}
          terminal={terminal}
          agent={agent}
        />
      ) : (
        <Resizable.Root>
          <Resizable.Panel defaultSize={20} minSize={14} collapsible>
            {project}
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize files" />
          <Resizable.Panel>
            <Resizable.Root orientation="vertical">
              <Resizable.Panel defaultSize={58}>{changes}</Resizable.Panel>
              <Resizable.Handle aria-label="Resize terminal" />
              <Resizable.Panel>{terminal}</Resizable.Panel>
            </Resizable.Root>
          </Resizable.Panel>
          <Resizable.Handle aria-label="Resize agent" />
          <Resizable.Panel defaultSize={30} minSize={22}>
            {agent}
          </Resizable.Panel>
        </Resizable.Root>
      )}
    </div>
  );
}

const restore = () => {};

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
      checkpoint={<Checkpoint label="Before the fix" time="10:42" disabled onRestore={restore} />}
    />
  ),
};

export const WorkspaceReadyForReview: Story = {
  render: () => (
    <Workspace
      status={<AgentStatus status="done" />}
      terminal={<TerminalOutput command="pnpm test" output={doneOutput} />}
      plan={<Plan title={planTitle} steps={doneSteps} />}
      checkpoint={<Checkpoint label="Before the fix" time="10:42" onRestore={restore} />}
    />
  ),
};
