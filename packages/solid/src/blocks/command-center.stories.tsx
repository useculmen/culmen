import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/alert.css";
import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/dialog.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/kbd.css";
import "@culmen/css/live-region.css";
import "@culmen/css/plan.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import type { ActivityEntry, PlanStep } from "@culmen/core";
import { shortcuts, useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Alert } from "../alert/alert.tsx";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { Empty } from "../empty/empty.tsx";
import { Heading } from "../heading/heading.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Plan } from "../plan/plan.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster } from "../toast/toast.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";

type RunState = "working" | "waiting" | "paused" | "done" | "error";

interface Run {
  id: string;
  task: string;
  repository: string;
  state: RunState;
  started: string;
  steps: PlanStep[];
  log: ActivityEntry[];
  approval?: { title: string; detail: string };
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

const encode = (place: Place) => {
  const params = new URLSearchParams({ filter: place.filter });
  if (place.run !== null) params.set("run", place.run);
  return `#${params}`;
};

const decode = (hash: string, fallback: Place): Place => {
  const params = new URLSearchParams(hash.slice(1));
  const filter = filters.find((entry) => entry.value === params.get("filter"));
  return filter === undefined ? fallback : { filter: filter.value, run: params.get("run") };
};

const rowId = (id: string) => `run-row-${id}`;

const border = "1px solid var(--culmen-color-border-default)";

const describedShortcuts = () =>
  shortcuts.list().filter((shortcut) => shortcut.description !== undefined);

type Load = "ready" | "loading" | "failed";

function CommandCenter(props: { initial?: Partial<Place>; load?: Load; data?: Run[] }) {
  const fallback = () => ({ ...home, ...props.initial });
  const [place, setPlace] = createSignal(() => decode(location.hash, fallback()));
  const [fleet, setFleet] = createSignal(() => props.data ?? runs);
  const [load, setLoad] = createSignal(() => props.load ?? "ready");
  const [help, setHelp] = createSignal(false);
  const [palette, setPalette] = createSignal(false);
  const [said, setSaid] = createSignal("");
  const paletteHint = useShortcutHint("mod+k");
  const toaster = createToaster();

  const go = (next: Partial<Place>) => {
    const target = { ...place(), ...next };
    history.replaceState(null, "", encode(target));
    setPlace(target);
  };

  const sync = () => setPlace(decode(location.hash, fallback()));

  onSettled(() => {
    addEventListener("hashchange", sync);
    return () => {
      removeEventListener("hashchange", sync);
      history.replaceState(null, "", location.pathname + location.search);
    };
  });

  const filter = createMemo(() => place().filter);
  const runId = createMemo(() => place().run);
  const shown = createMemo(() => {
    const states: readonly string[] =
      filters.find((entry) => entry.value === filter())?.states ?? [];
    return fleet().filter((run) => states.includes(run.state));
  });
  const open = createMemo(() => fleet().find((run) => run.id === runId()));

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
  };

  const reading = () => open() !== undefined;

  useShortcut("j", () => move(1), { repeat: true, description: "Open the next run" });
  useShortcut("k", () => move(-1), { repeat: true, description: "Open the previous run" });
  useShortcut("p", togglePause, { when: canPause, description: "Pause or resume the run" });
  useShortcut("a", () => answer(true), {
    when: () => open()?.approval !== undefined,
    description: "Approve the pending request",
  });
  useShortcut("?", () => setHelp(true), { description: "Show keyboard shortcuts" });
  useShortcut(
    "escape",
    () => {
      const closed = runId();
      go({ run: null });
      if (closed !== null) document.getElementById(rowId(closed))?.focus();
    },
    { when: reading, description: "Close the run" },
  );

  const act = (value: string) => {
    if (value === "pause") togglePause();
    else if (value === "approve") answer(true);
    else if (value === "shortcuts") setHelp(true);
    else if (value.startsWith("filter:")) go({ filter: value.slice(7) as Filter });
    else go({ run: value });
  };

  return (
    <div
      style={{
        display: "grid",
        "grid-template-rows": "auto minmax(0, 1fr)",
        "inline-size": "78rem",
        "block-size": "45.5rem",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
      }}
    >
      <header style={{ padding: "0.75rem 1.5rem", "border-block-end": border }}>
        <Stack direction="row" align="center" gap="3">
          <Heading level={1} size="md" style={{ flex: 1 }}>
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
          <Button variant="outline" onClick={() => setPalette(true)}>
            Commands <Kbd>{paletteHint.text()}</Kbd>
          </Button>
          <Button
            variant="ghost"
            aria-label="Keyboard shortcuts"
            aria-keyshortcuts="?"
            onClick={() => setHelp(true)}
          >
            ?
          </Button>
        </Stack>
      </header>
      <main
        style={{
          display: "grid",
          "grid-template-columns": "26rem minmax(0, 1fr)",
          "min-block-size": 0,
        }}
      >
        <section
          aria-label="Runs"
          aria-busy={load() === "loading" ? "true" : undefined}
          style={{ padding: "0.75rem", overflow: "auto", "border-inline-end": border }}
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
                  <Button variant="outline" size="sm" onClick={() => setLoad("ready")}>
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
                  <h2 class="culmen-empty__title">No runs here</h2>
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
              <ul style={{ margin: 0, padding: 0, "list-style": "none" }}>
                <For each={shown()} keyed={(run) => run.id}>
                  {(run) => (
                    <li>
                      <a
                        id={rowId(run().id)}
                        href={encode({ ...place(), run: run().id })}
                        aria-current={runId() === run().id ? "true" : undefined}
                        style={{
                          display: "block",
                          padding: "0.625rem 0.75rem",
                          "border-radius": "var(--culmen-radius-control)",
                          color: "inherit",
                          "text-decoration": "none",
                          background:
                            runId() === run().id ? "var(--culmen-color-bg-hover)" : "transparent",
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
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </Show>
        </section>
        <Show
          when={open()}
          fallback={
            <div style={{ display: "grid", "place-items": "center" }}>
              <Text tone="muted">
                Pick a run, or press <Kbd>J</Kbd> to open the first.
              </Text>
            </div>
          }
        >
          {(run) => (
            <section
              aria-labelledby="run-title"
              style={{ padding: "1.25rem 1.5rem", overflow: "auto" }}
            >
              <Stack gap="4">
                <Stack direction="row" align="center" gap="3">
                  <Stack gap="1" style={{ flex: 1 }}>
                    <Heading id="run-title" level={2} size="lg">
                      {run().task}
                    </Heading>
                    <Text size="sm" tone="muted">
                      {run().id} · {run().repository}
                    </Text>
                  </Stack>
                  <AgentStatus state={run().state} />
                  <Show when={canPause()}>
                    <Button variant="outline" aria-keyshortcuts="P" onClick={togglePause}>
                      {run().state === "paused" ? "Resume" : "Pause"} <Kbd>P</Kbd>
                    </Button>
                  </Show>
                </Stack>
                <Show when={run().approval}>
                  {(approval) => (
                    <ApprovalRequest
                      title={approval().title}
                      approveLabel="Approve"
                      aria-keyshortcuts="A"
                      onApprove={() => answer(true)}
                      onDeny={() => answer(false)}
                    >
                      {approval().detail}
                    </ApprovalRequest>
                  )}
                </Show>
                <Plan title="Plan" steps={run().steps} />
                <ActivityLog aria-label="Run activity" entries={run().log} />
              </Stack>
            </section>
          )}
        </Show>
      </main>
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
          <dl
            style={{
              display: "grid",
              "grid-template-columns": "1fr auto",
              gap: "0.5rem 1rem",
              margin: 0,
            }}
          >
            <Show when={help()}>
              <For each={describedShortcuts()}>
                {(shortcut) => (
                  <>
                    <dt>{shortcut.description}</dt>
                    <dd style={{ margin: 0 }}>
                      <Kbd>{shortcut.hint}</Kbd>
                    </dd>
                  </>
                )}
              </For>
            </Show>
          </dl>
          <Dialog.Actions>
            <Dialog.Close>Done</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

const meta = {
  title: "Blocks/Agent command center",
  parameters: { screenshot: { width: 1280, height: 760 }, layout: "fullscreen" },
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
