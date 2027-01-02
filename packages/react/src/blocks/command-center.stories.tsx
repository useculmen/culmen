import "@culmen/css/app-shell.css";
import "@culmen/css/action-group.css";
import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/alert.css";
import "@culmen/css/request-inbox.css";
import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/conversation.css";
import "@culmen/css/dialog.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/kbd.css";
import "@culmen/css/segmented-control.css";
import "@culmen/css/split-view.css";
import "@culmen/css/link-list.css";
import "@culmen/css/shortcut-list.css";
import "@culmen/css/live-region.css";
import "@culmen/css/menu.css";
import "@culmen/css/message.css";
import "@culmen/css/page-header.css";
import "@culmen/css/plan.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toast.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tooltip.css";
import { keepEqual, type CommandPaletteData } from "@culmen/core";
import { urlText } from "@culmen/core/url-state";
import {
  filters,
  home,
  log,
  minuteLog,
  minutePieces,
  minuteResponse,
  minuteStart,
  rowId,
  runs,
  type Filter,
  type Load,
  type Place,
  type Run,
} from "@culmen/conformance/samples/command-center";
import { clearHash, hashLink } from "@culmen/conformance/samples/hash-url";
import { useShortcut } from "@ui-sdk/react/shortcuts";
import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionGroup } from "../action-group/index.ts";
import { ActivityLog } from "../activity-log/activity-log.tsx";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Alert } from "../alert/index.ts";
import { AppShell } from "../app-shell/index.ts";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { CommandPalette } from "../command-palette/command-palette.tsx";
import { Conversation } from "../conversation/conversation.tsx";
import { Dialog } from "../dialog/index.ts";
import { Empty } from "../empty/index.ts";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Kbd } from "../kbd/kbd.tsx";
import { LinkList } from "../link-list/index.ts";
import { LiveRegion } from "../live-region/live-region.tsx";
import { Message } from "../message/message.tsx";
import { PageHeader } from "../page-header/index.ts";
import { Plan } from "../plan/plan.tsx";
import { RequestInbox } from "../request-inbox/request-inbox.tsx";
import { SegmentedControl } from "../segmented-control/index.ts";
import { ShortcutList } from "../shortcut-list/shortcut-list.tsx";
import { Skeleton } from "../skeleton/skeleton.tsx";
import { SplitView } from "../split-view/index.ts";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { createToaster, Toaster } from "../toast/index.ts";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { createHashStore } from "./hash-store.ts";
import { cached, useScreen } from "./screen-store.ts";
import { ShortcutButton } from "./shortcut-button.tsx";

const border = "1px solid var(--culmen-color-border-default)";

const headerActions = [
  { value: "commands", label: "Commands", icon: "command", keys: "mod+k" },
  { value: "shortcuts", label: "Keyboard shortcuts", icon: "help", labelHidden: true, keys: "?" },
] as const;

const minuteActions = [
  { value: "minute", label: "Play a busy minute", icon: "play" },
  ...headerActions,
] as const;

interface CenterState {
  fleet: readonly Run[];
  load: Load;
  help: boolean;
  palette: boolean;
  said: string;
}

interface CenterProps {
  initial?: Partial<Place>;
  load?: Load;
  data?: readonly Run[];
  minute?: boolean;
}

type RunSummary = Pick<Run, "id" | "task" | "repository" | "status" | "started">;

const summaryOf = ({ id, task, repository, status, started }: Run): RunSummary => ({
  id,
  task,
  repository,
  status,
  started,
});

const requestOf = ({ id, task, repository, approval }: Run) =>
  approval
    ? [
        {
          id,
          title: approval.title,
          kind: "approval" as const,
          agent: task,
          description: repository,
        },
      ]
    : [];

const keepingEqual = <T,>(work: (fleet: readonly Run[]) => T) => {
  let last: T | undefined;
  return cached((fleet: readonly Run[]) => (last = keepEqual(last, work(fleet))));
};

const commandsFor = (fleet: readonly Run[]): CommandPaletteData => [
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
    items: fleet.map(({ id, task }) => ({ value: id, label: task, keywords: [id] })),
  },
];

const focusRow = (id: string) => queueMicrotask(() => document.getElementById(rowId(id))?.focus());

const createCenter = ({ initial, load = "ready", data = runs }: CenterProps) => {
  const first = { ...home, ...initial };
  const store = createHashStore<CenterState>({
    fleet: data,
    load,
    help: false,
    palette: false,
    said: "",
  });
  const { get, set } = store;
  const filterParam = store.param("filter", urlText(first.filter));
  const runId = store.param("run", urlText(first.run));
  const toaster = createToaster();
  const timers: ReturnType<typeof setTimeout>[] = [];

  const summariesOf = keepingEqual((fleet) => fleet.map(summaryOf));
  const requestsOf = keepingEqual((fleet) => fleet.flatMap(requestOf));
  const summaries = () => summariesOf(get().fleet);
  const find = cached((all: readonly RunSummary[], chosen: Filter) => {
    const statuses: readonly string[] = filters.find(({ value }) => value === chosen)!.statuses;
    return all.filter(({ status }) => statuses.includes(status));
  });
  const commandsOf = keepingEqual(commandsFor);
  const filter = (): Filter =>
    filters.find(({ value }) => value === filterParam.read())?.value ?? home.filter;
  const shown = () => find(summaries(), filter());
  const open = () => get().fleet.find(({ id }) => id === runId.read());
  const canPause = () => {
    const status = open()?.status;
    return status === "running" || status === "paused";
  };

  const patch = (id: string, change: Partial<Run>) =>
    set({ fleet: get().fleet.map((run) => (run.id === id ? { ...run, ...change } : run)) });

  const stop = () => {
    for (const timer of timers.splice(0)) clearTimeout(timer);
  };

  const schedule = (seconds: number, act: () => void) =>
    void timers.push(setTimeout(act, seconds * 1000));

  const playMinute = () => {
    stop();
    set({ fleet: minuteStart });
    const [invoices, prices] = minuteStart as [Run, Run];
    minutePieces.forEach((_, index) =>
      schedule((30 * index) / minutePieces.length, () =>
        patch(invoices.id, {
          turn: { ...invoices.turn!, text: minutePieces.slice(0, index + 1).join("") },
        }),
      ),
    );
    minuteLog.forEach((_, index) =>
      schedule(6 * (index + 1), () =>
        patch(invoices.id, { log: log(invoices, ...minuteLog.slice(0, index + 1)) }),
      ),
    );
    schedule(30, () =>
      patch(invoices.id, {
        status: "waiting",
        log: log(invoices, ...minuteLog, {
          title: "Waiting for approval to drop the table",
          time: "10:55",
        }),
        turn: { ...invoices.turn!, text: minuteResponse, streaming: false, toolStatus: "done" },
        approval: {
          title: "Allow drop_table to run?",
          description: "Drops the table invoices_old. Reports that still read it stop working.",
          risk: "high",
        },
      }),
    );
    schedule(40, () =>
      patch(prices.id, {
        log: log(prices, { title: "Read 1,204 prices", time: "10:55", tone: "success" }),
      }),
    );
    schedule(48, () =>
      patch(prices.id, {
        status: "failed",
        log: log(prices, { title: "The price service did not answer", tone: "danger" }),
      }),
    );
  };

  return {
    ...store,
    toaster,
    runId,
    filter,
    summaries,
    shown,
    requests: () => requestsOf(get().fleet),
    commands: () => commandsOf(get().fleet),
    open,
    summary: () => summaries().find(({ id }) => id === runId.read()),
    canPause,
    stop,
    playMinute,
    setFilter: (next: Filter) => filterParam.write(next),
    move: (step: number) => {
      const list = shown();
      if (list.length === 0) return;
      const at = list.findIndex(({ id }) => id === runId.read());
      const next = list[Math.min(Math.max(at + step, 0), list.length - 1)]!;
      runId.write(next.id);
      focusRow(next.id);
    },
    close: () => {
      const closed = runId.read();
      runId.write(null);
      if (closed !== null) focusRow(closed);
    },
    togglePause: () => {
      const current = open();
      if (current === undefined || !canPause()) return;
      const { id, task, status: before } = current;
      const after = before === "paused" ? "running" : "paused";
      patch(id, { status: after });
      set({ said: `${task} ${after === "paused" ? "paused" : "resumed"}` });
      toaster.success(after === "paused" ? "Run paused" : "Run resumed", {
        description: task,
        action: {
          label: "Undo",
          onAction: () => {
            patch(id, { status: before });
            set({ said: `${task} is ${before} again` });
          },
        },
      });
    },
    answer: (isApproved: boolean) => {
      const current = open();
      if (current?.approval === undefined) return;
      const rest: Run = { ...current, status: isApproved ? "running" : "paused" };
      delete rest.approval;
      set({
        fleet: get().fleet.map((run) => (run.id === rest.id ? rest : run)),
        said: `${rest.task} ${isApproved ? "approved" : "denied and paused"}`,
      });
    },
  };
};

interface CenterPart {
  center: ReturnType<typeof createCenter>;
}

interface RequestPart extends CenterPart {
  request: RefObject<HTMLElement | null>;
}

const pressApprove = ({ current }: RequestPart["request"]) =>
  current?.querySelector<HTMLElement>(".culmen-approval-request__approve")?.click();

function CenterShortcuts({ center, request }: RequestPart) {
  useShortcut("j", () => center.move(1), { repeat: true, description: "Open the next run" });
  useShortcut("k", () => center.move(-1), { repeat: true, description: "Open the previous run" });
  useShortcut("p", center.togglePause, {
    when: center.canPause,
    description: "Pause or resume the run",
  });
  useShortcut("a", () => pressApprove(request), {
    when: () => center.open()?.approval !== undefined,
    description: "Approve the pending request",
  });
  useShortcut("?", () => center.set({ help: true }), { description: "Show keyboard shortcuts" });
  useShortcut("escape", center.close, {
    when: () => center.open() !== undefined,
    description: "Close the run",
  });
  return null;
}

function FilterSwitch({ center }: CenterPart) {
  const filter = useScreen(center, center.filter);
  return (
    <SegmentedControl
      label="Filter runs"
      labelHidden
      items={filters}
      value={filter}
      onValueChange={(next) => center.setFilter(next as Filter)}
    />
  );
}

function CenterHeader({ center, hasMinute }: CenterPart & { hasMinute: boolean }) {
  return (
    <PageHeader
      title="Agent runs"
      focus={false}
      actions={
        <ActionGroup
          actions={hasMinute ? minuteActions : headerActions}
          onAction={(value) => {
            if (value === "minute") center.playMinute();
            else if (value === "commands") center.set({ palette: true });
            else center.set({ help: true });
          }}
        />
      }
      style={{ padding: "0.75rem 1.5rem", borderBlockEnd: border }}
    >
      <FilterSwitch center={center} />
    </PageHeader>
  );
}

function Panes({ center, children }: CenterPart & { children: ReactNode }) {
  const isOpen = useScreen(center, () => center.open() !== undefined);
  return (
    <SplitView.Root
      open={isOpen}
      style={{ "--culmen-split-view-list-size": "26rem" } as CSSProperties}
    >
      {children}
    </SplitView.Root>
  );
}

function RunsLoading() {
  return (
    <Stack gap="4" style={{ padding: "0.5rem" }}>
      {[1, 2, 3, 4].map((line) => (
        <Stack key={line} gap="2">
          <Skeleton shape="text" />
          <Skeleton shape="text" style={{ inlineSize: "60%" }} />
        </Stack>
      ))}
    </Stack>
  );
}

function RunsFailed({ center }: CenterPart) {
  return (
    <Alert.Root tone="danger">
      <Alert.Title>The runs did not load</Alert.Title>
      <Alert.Description>
        <Stack gap="2" align="start">
          The server did not answer. Your runs keep going.
          <Button
            variant="outline"
            size="sm"
            startIcon="refresh"
            onClick={() => center.set({ load: "ready" })}
          >
            Try again
          </Button>
        </Stack>
      </Alert.Description>
    </Alert.Root>
  );
}

function NoRuns({ center }: CenterPart) {
  const hasRuns = useScreen(center, () => center.get().fleet.length > 0);
  return (
    <Empty.Root>
      <Empty.Title level={2}>No runs here</Empty.Title>
      <Empty.Description>
        {hasRuns
          ? "No run matches this filter."
          : "Start an agent and its run shows up in this list."}
      </Empty.Description>
      {hasRuns && (
        <Empty.Actions>
          <Button variant="outline" onClick={() => center.setFilter("all")}>
            Show all runs
          </Button>
        </Empty.Actions>
      )}
    </Empty.Root>
  );
}

function RequestList({ center }: CenterPart) {
  const requests = useScreen(center, center.requests);
  const runId = useScreen(center, center.runId.read);
  return (
    <RequestInbox
      items={requests}
      value={runId}
      onValueChange={(run) => {
        if (run !== null) center.runId.write(run);
      }}
    />
  );
}

function Requests({ center }: CenterPart) {
  const hasRequests = useScreen(center, () => center.requests().length > 0);
  if (!hasRequests) return null;
  return (
    <Stack gap="1" style={{ paddingBlockEnd: "0.75rem" }}>
      <Heading level={2} size="sm" style={{ paddingInline: "0.75rem" }}>
        Waiting for you
      </Heading>
      <RequestList center={center} />
    </Stack>
  );
}

interface RunRowProps {
  run: RunSummary;
  href: string;
  isOpen: boolean;
}

const RunRow = memo(function RunRow({ run, href, isOpen }: RunRowProps) {
  return (
    <LinkList.Item id={rowId(run.id)} href={href} current={isOpen} style={{ display: "block" }}>
      <Stack direction="row" align="center" justify="between" gap="2">
        <Text weight="medium" truncate>
          {run.task}
        </Text>
        <AgentStatus status={run.status} />
      </Stack>
      <Text size="sm" tone="muted">
        {run.repository} · started {run.started}
      </Text>
    </LinkList.Item>
  );
});

function RunRows({ center }: CenterPart) {
  const shown = useScreen(center, center.shown);
  const filter = useScreen(center, center.filter);
  const runId = useScreen(center, center.runId.read);
  return (
    <LinkList.Root>
      {shown.map((run) => (
        <RunRow
          key={run.id}
          run={run}
          href={hashLink({ filter, run: run.id })}
          isOpen={runId === run.id}
        />
      ))}
    </LinkList.Root>
  );
}

function ShownRuns({ center }: CenterPart) {
  const load = useScreen(center, () => center.get().load);
  const isEmpty = useScreen(center, () => center.shown().length === 0);
  if (load === "loading") return <RunsLoading />;
  if (load === "failed") return <RunsFailed center={center} />;
  if (isEmpty) return <NoRuns center={center} />;
  return (
    <>
      <Requests center={center} />
      <RunRows center={center} />
    </>
  );
}

function RunsPane({ center }: CenterPart) {
  const isLoading = useScreen(center, () => center.get().load === "loading");
  return (
    <section
      aria-label="Runs"
      aria-busy={isLoading ? "true" : undefined}
      style={{ padding: "0.75rem" }}
    >
      <ShownRuns center={center} />
    </section>
  );
}

function RunHeader({ center }: CenterPart) {
  const run = useScreen(center, center.summary);
  if (!run) return null;
  const isPaused = run.status === "paused";
  return (
    <Stack direction="row" align="center" gap="3" wrap style={{ padding: "1.25rem 1.5rem 0.5rem" }}>
      <Stack gap="1" style={{ flex: "1 1 16rem" }}>
        <Heading id="run-title" level={2} size="lg">
          {run.task}
        </Heading>
        <Text size="sm" tone="muted">
          {run.id} · {run.repository}
        </Text>
      </Stack>
      <AgentStatus status={run.status} />
      {(isPaused || run.status === "running") && (
        <ShortcutButton
          startIcon={isPaused ? "play" : "pause"}
          keys="p"
          variant="outline"
          onClick={center.togglePause}
        >
          {isPaused ? "Resume" : "Pause"}
        </ShortcutButton>
      )}
      <IconButton
        icon="close"
        aria-label="Close"
        aria-keyshortcuts="Escape"
        onClick={center.close}
      />
    </Stack>
  );
}

interface RunApprovalProps {
  center: CenterPart["center"];
  request: RefObject<HTMLDivElement | null>;
  detail: RefObject<HTMLElement | null>;
}

function RunApproval({ center, request, detail }: RunApprovalProps) {
  const runId = useScreen(center, center.runId.read);
  const approval = useScreen(center, () => center.open()?.approval);
  if (!approval) return null;
  const answer = (isApproved: boolean) => {
    center.answer(isApproved);
    queueMicrotask(() => detail.current?.focus({ preventScroll: true }));
  };
  return (
    <div key={runId} ref={request}>
      <ApprovalRequest
        title={approval.title}
        risk={approval.risk ?? "low"}
        approveLabel="Approve"
        aria-keyshortcuts="A"
        onApprove={() => answer(true)}
        onDeny={() => answer(false)}
      >
        {approval.description}
      </ApprovalRequest>
    </div>
  );
}

function TurnText({ center }: CenterPart) {
  return useScreen(center, () => center.open()?.turn?.text);
}

function TurnTool({ center }: CenterPart) {
  const tool = useScreen(center, () => center.open()?.turn?.tool);
  const status = useScreen(center, () => center.open()?.turn?.toolStatus);
  return tool && status && <ToolCall tool={tool} status={status} />;
}

function TurnMessage({ center }: CenterPart) {
  const isStreaming = useScreen(center, () => center.open()?.turn?.streaming ?? false);
  return (
    <Message author="Agent" streaming={isStreaming}>
      <TurnText center={center} />
      <TurnTool center={center} />
    </Message>
  );
}

function RunTurn({ center }: CenterPart) {
  const hasTurn = useScreen(center, () => center.open()?.turn !== undefined);
  if (!hasTurn) return null;
  return (
    <Conversation aria-label="Conversation">
      <TurnMessage center={center} />
    </Conversation>
  );
}

function RunPlan({ center }: CenterPart) {
  const steps = useScreen(center, () => center.open()?.steps);
  return steps && <Plan title="Plan" steps={steps} />;
}

function RunLog({ center }: CenterPart) {
  const entries = useScreen(center, () => center.open()?.log);
  return entries && <ActivityLog aria-label="Run activity" entries={entries} />;
}

function RunDetail({ center, request }: Pick<RunApprovalProps, "center" | "request">) {
  const isOpen = useScreen(center, () => center.open() !== undefined);
  const detail = useRef<HTMLElement>(null);
  if (!isOpen)
    return (
      <div style={{ display: "grid", placeItems: "center", blockSize: "100%" }}>
        <Text tone="muted">
          Pick a run, or press <Kbd>J</Kbd> to open the first.
        </Text>
      </div>
    );
  return (
    <article
      aria-labelledby="run-title"
      style={{
        display: "grid",
        gridTemplateRows: "auto minmax(0, 1fr)",
        gridTemplateColumns: "minmax(0, 1fr)",
        blockSize: "100%",
      }}
    >
      <RunHeader center={center} />
      <Stack
        ref={detail}
        gap="4"
        tabIndex={0}
        role="region"
        aria-labelledby="run-title"
        style={{ padding: "0.5rem 1.5rem 1.25rem", overflow: "auto" }}
      >
        <RunApproval center={center} request={request} detail={detail} />
        <RunTurn center={center} />
        <RunPlan center={center} />
        <RunLog center={center} />
      </Stack>
    </article>
  );
}

function Announcement({ center }: CenterPart) {
  return <LiveRegion>{useScreen(center, () => center.get().said)}</LiveRegion>;
}

function Commands({ center, request }: RequestPart) {
  const open = useScreen(center, () => center.get().palette);
  const items = useScreen(center, center.commands);
  const act = (value: string) => {
    if (value === "pause") center.togglePause();
    else if (value === "approve") setTimeout(() => pressApprove(request));
    else if (value === "shortcuts") center.set({ help: true });
    else if (value.startsWith("filter:")) center.setFilter(value.slice(7) as Filter);
    else center.runId.write(value);
  };
  return (
    <CommandPalette
      shortcut="mod+k"
      open={open}
      onOpenChange={(palette) => center.set({ palette })}
      onAction={act}
      items={items}
    />
  );
}

function Help({ center }: CenterPart) {
  const open = useScreen(center, () => center.get().help);
  return (
    <Dialog.Root open={open} onOpenChange={(help) => center.set({ help })}>
      <Dialog.Content size="sm">
        <Dialog.Title>Keyboard shortcuts</Dialog.Title>
        <Dialog.Description>They pause while you type in a field.</Dialog.Description>
        <Dialog.Body>{open && <ShortcutList />}</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function CommandCenter(props: CenterProps) {
  const [center] = useState(() => createCenter(props));
  const request = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      center.stop();
      clearHash();
    },
    [center],
  );
  return (
    <AppShell.Root>
      <CenterShortcuts center={center} request={request} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gridTemplateRows: "auto minmax(0, 1fr)",
          blockSize: "100dvh",
          background: "var(--culmen-color-bg-canvas)",
          color: "var(--culmen-color-fg-default)",
          fontFamily: "var(--culmen-font-family-text)",
        }}
      >
        <CenterHeader center={center} hasMinute={props.minute ?? false} />
        <AppShell.Main style={{ minBlockSize: 0 }}>
          <Panes center={center}>
            <SplitView.List>
              <RunsPane center={center} />
            </SplitView.List>
            <SplitView.Detail>
              <RunDetail center={center} request={request} />
            </SplitView.Detail>
          </Panes>
        </AppShell.Main>
        <Announcement center={center} />
        <Toaster toaster={center.toaster} />
        <Commands center={center} request={request} />
        <Help center={center} />
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Agent command center",
  parameters: {
    screenshot: { width: 1280, height: 760 },
    layout: "fullscreen",
    docs: { story: { height: "48rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const CenterNeedsApproval: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <CommandCenter initial={{ run: "run-418" }} />,
};

export const CenterNothingOpen: Story = {
  parameters: { phoneHeight: 896 },
  render: () => <CommandCenter />,
};

export const CenterRunWorking: Story = {
  render: () => <CommandCenter initial={{ filter: "active", run: "run-417" }} />,
};

export const CenterBusyMinute: Story = {
  render: () => <CommandCenter initial={{ run: "run-420" }} data={minuteStart} minute />,
};

export const CenterLoading: Story = { render: () => <CommandCenter load="loading" /> };

export const CenterLoadFailed: Story = { render: () => <CommandCenter load="failed" /> };

export const CenterNoRuns: Story = { render: () => <CommandCenter data={[]} /> };
