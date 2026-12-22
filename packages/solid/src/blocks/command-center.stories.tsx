import "@culmen/css/app-shell.css";
import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/alert.css";
import "@culmen/css/attention-inbox.css";
import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/dialog.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/kbd.css";
import "@culmen/css/split-view.css";
import "@culmen/css/link-list.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/live-region.css";
import "@culmen/css/plan.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import type { ActivityEntry, PlanStep } from "@culmen/core";
import "@culmen/css/tooltip.css";
import { useShortcut } from "@ui-sdk/solid/shortcuts";
import { urlText } from "@culmen/core/url-state";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Alert } from "../alert/alert.tsx";
import { AttentionInbox } from "../attention-inbox/attention-inbox.tsx";
import { ApprovalRequest, type ApprovalRisk } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Empty } from "../empty/empty.tsx";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { SplitView } from "../split-view/split-view.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Plan } from "../plan/plan.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster } from "../toast/toast.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { createUrlState } from "../url-state/url-state.ts";
import { ShortcutButton } from "./shortcut-button.tsx";
import { clearHash, hashLink, hashUrl } from "./hash-url.ts";
import { withIcons } from "../story-support/icons.tsx";

type RunState = "working" | "waiting" | "paused" | "done" | "error";

interface Run {
  id: string;
  task: string;
  repository: string;
  state: RunState;
  started: string;
  steps: PlanStep[];
  log: ActivityEntry[];
  approval?: { title: string; detail: string; risk?: ApprovalRisk };
}

const runs: Run[] = [
  {
    id: "run-418",
    task: "Fix the upload retry loop",
    repository: "acme/web",
    state: "waiting",
    started: "10:41",
    steps: [
      { label: "Reproduce the failure", status: "done" },
      { label: "Limit the retries", status: "done" },
      { label: "Push the branch", status: "active" },
    ],
    log: [
      { title: "Read the failing test", detail: "upload.test.ts", time: "10:41" },
      { title: "Fixed the retry loop", detail: "2 files changed", time: "10:43", tone: "success" },
      { title: "Waiting for approval to push", time: "10:44" },
    ],
    approval: {
      title: "Allow git_push to run?",
      detail: "Pushes the branch fix/upload-retry to origin. It changes no other branch.",
    },
  },
  {
    id: "run-417",
    task: "Upgrade the date library",
    repository: "acme/web",
    state: "working",
    started: "10:32",
    steps: [
      { label: "Update the dependency", status: "done" },
      { label: "Fix the type errors", status: "active" },
      { label: "Run the tests", status: "pending" },
    ],
    log: [
      { title: "Updated the dependency", time: "10:33" },
      { title: "Fixing 14 type errors", detail: "6 files left", time: "10:39" },
    ],
  },
  {
    id: "run-416",
    task: "Rotate the staging keys",
    repository: "acme/infra",
    state: "waiting",
    started: "10:20",
    steps: [
      { label: "Create the new keys", status: "done" },
      { label: "Delete the old keys", status: "active" },
    ],
    log: [
      { title: "Created two keys", time: "10:21", tone: "success" },
      { title: "Waiting for approval to delete", time: "10:22" },
    ],
    approval: {
      title: "Allow delete_keys to run?",
      detail: "Deletes the two old staging keys. Services that still use them lose access.",
      risk: "high",
    },
  },
  {
    id: "run-415",
    task: "Write release notes for 2.4",
    repository: "acme/docs",
    state: "done",
    started: "09:58",
    steps: [
      { label: "Read the merged changes", status: "done" },
      { label: "Draft the notes", status: "done" },
    ],
    log: [{ title: "Opened a pull request", detail: "docs: 2.4 notes", time: "10:06" }],
  },
  {
    id: "run-412",
    task: "Migrate the billing tables",
    repository: "acme/api",
    state: "error",
    started: "09:20",
    steps: [
      { label: "Write the migration", status: "done" },
      { label: "Run it on staging", status: "failed" },
    ],
    log: [{ title: "Migration failed on staging", detail: "A column is missing", tone: "danger" }],
  },
];

const filters = [
  { value: "all", label: "All", states: ["working", "waiting", "paused", "done", "error"] },
  { value: "active", label: "Active", states: ["working", "waiting", "paused"] },
  { value: "attention", label: "Needs you", states: ["waiting", "error"] },
] as const;

type Filter = (typeof filters)[number]["value"];

interface Place {
  filter: Filter;
  run: string | null;
}

const home: Place = { filter: "all", run: null };

const rowId = (id: string) => `run-row-${id}`;

const border = "1px solid var(--culmen-color-border-default)";

type Load = "ready" | "loading" | "failed";

function CommandCenter(props: {
  initial?: Partial<Place>;
  load?: Load;
  data?: Run[];
  inlineSize?: string;
}) {
  const source = { source: hashUrl };
  const initial = untrack(() => ({ ...home, ...props.initial }));
  const [filterParam, setFilter] = createUrlState("filter", urlText(initial.filter), source);
  const [runId, setRun] = createUrlState("run", urlText(initial.run), source);
  const [fleet, setFleet] = createSignal(() => props.data ?? runs);
  const [load, setLoad] = createSignal(() => props.load ?? "ready");
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const [said, setSaid] = createSignal("");
  const toaster = createToaster();
  let request: HTMLDivElement | undefined;
  let detail: HTMLDivElement | undefined;

  const go = (next: Partial<Place>) => {
    if (next.filter !== undefined) setFilter(next.filter);
    if (next.run !== undefined) setRun(next.run);
  };

  onCleanup(clearHash);

  const filter = createMemo(
    () => filters.find((entry) => entry.value === filterParam())?.value ?? home.filter,
  );
  const shown = createMemo(() => {
    const states: readonly string[] =
      filters.find((entry) => entry.value === filter())?.states ?? [];
    return fleet().filter((run) => states.includes(run.state));
  });
  const open = createMemo(() => fleet().find((run) => run.id === runId()));
  const requests = createMemo(() =>
    fleet().flatMap(({ id, task, repository, approval }) =>
      approval
        ? [
            {
              id,
              title: approval.title,
              kind: "approval" as const,
              agent: task,
              detail: repository,
            },
          ]
        : [],
    ),
  );

  const patch = (id: string, change: Partial<Run>) =>
    setFleet((list) => list.map((run) => (run.id === id ? { ...run, ...change } : run)));

  const move = (step: number) => {
    const list = shown();
    if (list.length === 0) return;
    const at = list.findIndex((run) => run.id === runId());
    const next = list[Math.min(Math.max(at + step, 0), list.length - 1)]!;
    go({ run: next.id });
    queueMicrotask(() => document.getElementById(rowId(next.id))?.focus());
  };

  const canPause = () => {
    const state = open()?.state;
    return state === "working" || state === "paused";
  };

  const togglePause = () => {
    const current = open();
    if (current === undefined || !canPause()) return;
    const before = current.state;
    const after = before === "paused" ? "working" : "paused";
    patch(current.id, { state: after });
    setSaid(`${current.task} ${after === "paused" ? "paused" : "resumed"}`);
    toaster.success(after === "paused" ? "Run paused" : "Run resumed", {
      description: current.task,
      action: {
        label: "Undo",
        onAction: () => {
          patch(current.id, { state: before });
          setSaid(`${current.task} is ${before} again`);
        },
      },
    });
  };

  const answer = (approved: boolean) => {
    const current = open();
    if (current?.approval === undefined) return;
    const rest = { ...current, state: approved ? "working" : "paused" } satisfies Run;
    delete (rest as Run).approval;
    setFleet((list) => list.map((run) => (run.id === current.id ? rest : run)));
    setSaid(`${current.task} ${approved ? "approved" : "denied and paused"}`);
    queueMicrotask(() => detail?.focus({ preventScroll: true }));
  };

  const pressApprove = () =>
    request?.querySelector<HTMLElement>(".culmen-approval-request__approve")?.click();

  const reading = () => open() !== undefined;

  useShortcut("j", () => move(1), { repeat: true, description: "Open the next run" });
  useShortcut("k", () => move(-1), { repeat: true, description: "Open the previous run" });
  useShortcut("p", togglePause, { when: canPause, description: "Pause or resume the run" });
  useShortcut("a", pressApprove, {
    when: () => open()?.approval !== undefined,
    description: "Approve the pending request",
  });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });
  const close = () => {
    const closed = runId();
    go({ run: null });
    if (closed !== null) queueMicrotask(() => document.getElementById(rowId(closed))?.focus());
  };

  useShortcut("escape", close, { when: reading, description: "Close the run" });

  const act = (value: string) => {
    if (value === "pause") togglePause();
    else if (value === "approve") setTimeout(pressApprove);
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("filter:")) go({ filter: value.slice(7) as Filter });
    else go({ run: value });
  };

  return (
    <AppShell.Root>
      <div
        style={{
          display: "grid",
          "grid-template-columns": "minmax(0, 1fr)",
          "grid-template-rows": "auto minmax(0, 1fr)",
          "inline-size": props.inlineSize ?? "78rem",
          "block-size": "45.5rem",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
          "font-family": "var(--culmen-font-family-text)",
        }}
      >
        <header style={{ padding: "0.75rem 1.5rem", "border-block-end": border }}>
          <Stack direction="row" align="center" gap="3" wrap>
            <Heading level={1} size="md" style={{ flex: "1 0 auto" }}>
              Agent runs
            </Heading>
            <ToggleGroup
              aria-label="Filter runs"
              value={[filter()]}
              deselectable={false}
              onValueChange={(value: string[]) => go({ filter: (value[0] ?? "all") as Filter })}
            >
              <For each={filters}>
                {(entry) => (
                  <Toggle variant="outline" value={entry.value}>
                    {entry.label}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
            <ShortcutButton
              startIcon="command"
              keys="mod+k"
              variant="outline"
              onClick={() => setPalette(true)}
            >
              Commands
            </ShortcutButton>
            <IconButton
              icon="help"
              aria-label="Keyboard shortcuts"
              aria-keyshortcuts="?"
              onClick={() => setHelp(true)}
            />
          </Stack>
        </header>
        <AppShell.Main style={{ "min-block-size": 0 }}>
          <SplitView.Root
            open={open() !== undefined}
            style={{ "--culmen-split-view-list-size": "26rem" }}
          >
            <SplitView.List>
              <section
                aria-label="Runs"
                aria-busy={load() === "loading" ? "true" : undefined}
                style={{ padding: "0.75rem" }}
              >
                <Show when={load() === "loading"}>
                  <Stack gap="4" style={{ padding: "0.5rem" }}>
                    <For each={[1, 2, 3, 4]}>
                      {() => (
                        <Stack gap="2">
                          <Skeleton shape="text" />
                          <Skeleton shape="text" style={{ "inline-size": "60%" }} />
                        </Stack>
                      )}
                    </For>
                  </Stack>
                </Show>
                <Show when={load() === "failed"}>
                  <Alert.Root variant="danger">
                    <Alert.Title>The runs did not load</Alert.Title>
                    <Alert.Description>
                      <Stack gap="2" align="start">
                        The server did not answer. Your runs keep going.
                        <Button
                          variant="outline"
                          size="sm"
                          startIcon="refresh"
                          onClick={() => setLoad("ready")}
                        >
                          Try again
                        </Button>
                      </Stack>
                    </Alert.Description>
                  </Alert.Root>
                </Show>
                <Show when={load() === "ready"}>
                  <Show
                    when={shown().length > 0}
                    fallback={
                      <Empty.Root>
                        <Empty.Title level={2}>No runs here</Empty.Title>
                        <Empty.Description>
                          {fleet().length === 0
                            ? "Start an agent and its run shows up in this list."
                            : "No run matches this filter."}
                        </Empty.Description>
                        <Show when={fleet().length > 0}>
                          <Empty.Actions>
                            <Button variant="outline" onClick={() => go({ filter: "all" })}>
                              Show all runs
                            </Button>
                          </Empty.Actions>
                        </Show>
                      </Empty.Root>
                    }
                  >
                    <Show when={requests().length > 0}>
                      <Stack gap="1" style={{ "padding-block-end": "0.75rem" }}>
                        <Heading level={2} size="sm" style={{ "padding-inline": "0.75rem" }}>
                          Waiting for you
                        </Heading>
                        <AttentionInbox
                          items={requests()}
                          value={runId()}
                          onValueChange={(run) => {
                            if (run !== null) go({ run });
                          }}
                        />
                      </Stack>
                    </Show>
                    <LinkList.Root>
                      <For each={shown()} keyed={(run) => run.id}>
                        {(run) => (
                          <LinkList.Item
                            id={rowId(run().id)}
                            href={hashLink({ filter: filter(), run: run().id })}
                            current={runId() === run().id}
                            style={{
                              display: "block",
                            }}
                          >
                            <Stack direction="row" align="center" justify="between" gap="2">
                              <Text weight="medium" truncate>
                                {run().task}
                              </Text>
                              <AgentStatus state={run().state} />
                            </Stack>
                            <Text size="sm" tone="muted">
                              {run().repository} · started {run().started}
                            </Text>
                          </LinkList.Item>
                        )}
                      </For>
                    </LinkList.Root>
                  </Show>
                </Show>
              </section>
            </SplitView.List>
            <SplitView.Detail>
              <Show
                when={open()}
                fallback={
                  <div style={{ display: "grid", "place-items": "center", "block-size": "100%" }}>
                    <Text tone="muted">
                      Pick a run, or press <Kbd>J</Kbd> to open the first.
                    </Text>
                  </div>
                }
              >
                {(run) => (
                  <article
                    aria-labelledby="run-title"
                    style={{
                      display: "grid",
                      "grid-template-rows": "auto minmax(0, 1fr)",
                      "block-size": "100%",
                    }}
                  >
                    <Stack
                      direction="row"
                      align="center"
                      gap="3"
                      wrap
                      style={{ padding: "1.25rem 1.5rem 0.5rem" }}
                    >
                      <Stack gap="1" style={{ flex: "1 1 16rem" }}>
                        <Heading id="run-title" level={2} size="lg">
                          {run().task}
                        </Heading>
                        <Text size="sm" tone="muted">
                          {run().id} · {run().repository}
                        </Text>
                      </Stack>
                      <AgentStatus state={run().state} />
                      <Show when={canPause()}>
                        <ShortcutButton
                          startIcon={run().state === "paused" ? "play" : "pause"}
                          keys="p"
                          variant="outline"
                          onClick={togglePause}
                        >
                          {run().state === "paused" ? "Resume" : "Pause"}
                        </ShortcutButton>
                      </Show>
                      <IconButton
                        icon="close"
                        aria-label="Close"
                        aria-keyshortcuts="Escape"
                        onClick={close}
                      />
                    </Stack>
                    <Stack
                      ref={detail}
                      gap="4"
                      tabindex="0"
                      role="region"
                      aria-labelledby="run-title"
                      style={{ padding: "0.5rem 1.5rem 1.25rem", overflow: "auto" }}
                    >
                      <Show when={run().approval} keyed>
                        {(approval) => (
                          <div ref={request}>
                            <ApprovalRequest
                              title={approval.title}
                              risk={approval.risk ?? "low"}
                              approveLabel="Approve"
                              aria-keyshortcuts="A"
                              onApprove={() => answer(true)}
                              onDeny={() => answer(false)}
                            >
                              {approval.detail}
                            </ApprovalRequest>
                          </div>
                        )}
                      </Show>
                      <Plan title="Plan" steps={run().steps} />
                      <ActivityLog aria-label="Run activity" entries={run().log} />
                    </Stack>
                  </article>
                )}
              </Show>
            </SplitView.Detail>
          </SplitView.Root>
        </AppShell.Main>
        <LiveRegion>{said()}</LiveRegion>
        <Toaster toaster={toaster} />
        <CommandPalette
          shortcut="mod+k"
          open={palette()}
          onOpenChange={setPalette}
          onAction={act}
          items={[
            {
              type: "group",
              label: "Actions",
              items: [
                { value: "pause", label: "Pause or resume the run", shortcut: "p" },
                { value: "approve", label: "Approve the pending request", shortcut: "a" },
                { value: "shortcuts", label: "Show keyboard shortcuts", shortcut: "?" },
              ],
            },
            {
              type: "group",
              label: "Filters",
              items: filters.map((entry) => ({
                value: `filter:${entry.value}`,
                label: `Show ${entry.label.toLowerCase()}`,
              })),
            },
            {
              type: "group",
              label: "Runs",
              items: fleet().map((run) => ({ value: run.id, label: run.task, keywords: [run.id] })),
            },
          ]}
        />
        <Dialog.Root open={help()} onOpenChange={setHelp}>
          <Dialog.Content size="sm">
            <Dialog.Title>Keyboard shortcuts</Dialog.Title>
            <Dialog.Description>They pause while you type in a field.</Dialog.Description>
            <Show when={help()}>
              <ShortcutList />
            </Show>
            <Dialog.Actions>
              <Dialog.Close>Done</Dialog.Close>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog.Root>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Agent command center",
  decorators: [withIcons],
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const CenterNeedsApproval: Story = {
  render: () => <CommandCenter initial={{ run: "run-418" }} />,
};

export const CenterRunWorking: Story = {
  render: () => <CommandCenter initial={{ filter: "active", run: "run-417" }} />,
};

export const CenterLoading: Story = { render: () => <CommandCenter load="loading" /> };

export const CenterLoadFailed: Story = { render: () => <CommandCenter load="failed" /> };

export const CenterNoRuns: Story = { render: () => <CommandCenter data={[]} /> };

const phone = {
  screenshot: { width: 392, height: 760 },
  layout: "fullscreen",
  docs: { story: { height: "48rem" } },
};

export const CenterPhoneRuns: Story = {
  parameters: phone,
  render: () => <CommandCenter inlineSize="22.5rem" />,
};

export const CenterPhoneRunOpen: Story = {
  parameters: phone,
  render: () => <CommandCenter inlineSize="22.5rem" initial={{ run: "run-418" }} />,
};
