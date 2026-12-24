import "@culmen/css/agent-status.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/message.css";
import "@culmen/css/plan.css";
import "@culmen/css/run-timeline.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/toggle.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tooltip.css";
import {
  formatElapsed,
  keepEqual,
  type ChatMessage,
  type MessagePart,
  type PlanStepStatus,
  type ToolCallStatus,
} from "@culmen/core";
import {
  createRunLog,
  createRunPlayer,
  createRunReplay,
  runTimelineRows,
  type Actor,
  type ReportedEvent,
  type RunState,
} from "@culmen/core/engines/runs";
import { pauseIcon, playIcon, skipNextIcon, skipPreviousIcon } from "@culmen/icons";
import { memo, useEffect, useState, useSyncExternalStore } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Empty } from "../empty/index.ts";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Message } from "../message/message.tsx";
import { Plan } from "../plan/plan.tsx";
import { RunTimeline } from "../run-timeline/run-timeline.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { ToggleGroup } from "../toggle-group/toggle-group.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";

const minute = 60_000;
const day = Date.UTC(2026, 7, 20, 10, 24);
const maya: Actor = { kind: "person", id: "maya", name: "Maya" };

type Unsent<T> = T extends unknown ? Omit<T, "id" | "runId" | "at"> : never;

const recordRun = () => {
  const log = createRunLog();
  let count = 0;
  const base = (runId: string, minutes: number) => ({
    id: String((count += 1)),
    runId,
    at: day + minutes * minute,
  });
  const report = (minutes: number, runId: string, event: Unsent<ReportedEvent>) =>
    log.report({ ...event, ...base(runId, minutes) } as ReportedEvent);

  const part = (minutes: number, runId: string, messageId: string, given: MessagePart) =>
    report(minutes, runId, { type: "message", change: { type: "part", messageId, part: given } });
  const message = (minutes: number, runId: string, from: ChatMessage["from"], id: string) =>
    report(minutes, runId, {
      type: "message",
      change: { type: "message", message: { id, from, parts: [] } },
    });
  const say = (minutes: number, runId: string, id: string, text: string) => {
    message(minutes, runId, "assistant", id);
    const words = text.match(/\S+\s*/g)!;
    part(minutes, runId, id, { type: "text", id: "text", text: "", streaming: true });
    for (const [index, delta] of words.entries())
      report(minutes + index * 0.02, runId, {
        type: "message",
        change: {
          type: "delta",
          messageId: id,
          partId: "text",
          delta,
          done: index === words.length - 1,
        },
      });
  };
  const call =
    (runId: string, messageId: string, id: string, tool: string, input: string) =>
    (minutes: number, status: ToolCallStatus, output?: string) =>
      part(minutes, runId, messageId, {
        type: "tool-call",
        id,
        tool,
        status,
        input,
        ...(output === undefined ? {} : { output }),
      });
  const plan = (minutes: number, ...statuses: PlanStepStatus[]) =>
    report(minutes, "billing", {
      type: "plan",
      version: 1,
      steps: ["Copy the invoice table", "Compare the totals", "Switch reads to the new API"].map(
        (label, index) => ({ id: String(index), label, status: statuses[index]! }),
      ),
    });

  report(0, "billing", {
    type: "run.started",
    agentId: "Billing agent",
    title: "Move billing to the new API",
  });
  message(0, "billing", "user", "ask");
  part(0, "billing", "ask", {
    type: "text",
    id: "text",
    text: "Move billing to the new API. Do not lose an invoice.",
    streaming: false,
  });
  say(0.5, "billing", "start", "I will copy the invoices first, then compare the totals.");
  plan(1.5, "running", "pending", "pending");

  report(3, "schema", {
    type: "run.started",
    parentId: "billing",
    agentId: "Schema helper",
    title: "Copy the invoice table",
  });
  say(3, "schema", "read", "Reading the table before I copy it.");
  const read = call("schema", "read", "read-schema", "read_schema", "table: invoices");
  read(3.6, "running");
  read(4.1, "done", "14 columns, 48,210 rows");
  const copy = call("schema", "read", "copy-rows", "copy_rows", "rows: all");
  copy(4.4, "running");
  copy(8, "failed", "The connection closed after 31,000 rows");
  report(8, "schema", { type: "run.status", status: "failed", reason: "The connection closed" });
  report(8.8, "schema", {
    type: "run.started",
    parentId: "billing",
    agentId: "Schema helper",
    title: "Copy the invoice table",
  });
  say(8.8, "schema", "again", "The connection closed, so I go on in batches of 5,000 rows.");
  const batches = call("schema", "again", "copy-batches", "copy_rows", "rows: 31,001 to 48,210");
  batches(9.4, "running");

  say(9, "billing", "ask-first", "The new API needs a key for live data. May I create one?");
  const key = call("billing", "ask-first", "create-key", "create_api_key", "scope: billing");
  key(9.5, "waiting");
  report(9.5, "billing", {
    type: "request",
    request: {
      kind: "approval",
      id: "key",
      title: "Create an API key for billing",
      effect: "consequential",
      toolCallId: "create-key",
    },
  });
  report(9.5, "billing", { type: "run.status", status: "waiting" });
  log.decide(maya, {
    ...base("billing", 12.2),
    type: "request.closed",
    requestId: "key",
    how: "answered",
    answer: { kind: "approval", decision: "approve" },
  });
  report(12.2, "billing", { type: "run.status", status: "running" });
  key(12.2, "running");
  key(12.6, "done", "Created");

  batches(14.6, "done", "17,210 rows");
  report(14.6, "schema", { type: "run.status", status: "done" });
  plan(14.6, "done", "running", "pending");
  report(15, "tests", {
    type: "run.started",
    parentId: "billing",
    agentId: "Test helper",
    title: "Compare the totals",
  });
  say(15, "tests", "compare", "I compare the totals of each month in both tables.");
  const compare = call("tests", "compare", "sum", "compare_totals", "months: 14");
  compare(15.6, "running");
  compare(19.4, "done", "All 14 months match");
  report(19.4, "tests", { type: "run.status", status: "done" });
  plan(19.4, "done", "done", "running");
  say(19.8, "billing", "switch", "All totals match. I switch the reads to the new API.");
  plan(22, "done", "done", "done");
  say(22, "billing", "end", "Billing now reads from the new API. All 48,210 invoices are there.");
  report(24, "billing", { type: "run.status", status: "done" });
  return log;
};

const clock = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

const speeds = [
  ["10", "10×"],
  ["60", "60×"],
  ["200", "200×"],
] as const;

const createReplayView = (minutes: number, run: string) => {
  const log = recordRun();
  const replay = createRunReplay(log);
  const { start, end } = replay.range()!;
  const listeners = new Set<() => void>();
  let state = { time: start + minutes * minute, selected: run, playing: false, speed: "60" };
  let shown: { seq: number; selected: string; run: RunState | undefined } | undefined;
  const set = (next: Partial<typeof state>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  const player = createRunPlayer(replay, {
    time: () => state.time,
    onTime: (time) => set({ time }),
    speed: () => Number(state.speed),
    longestGap: 2 * minute,
    onEnd: () => set({ playing: false }),
  });
  const pause = () => {
    player.pause();
    set({ playing: false });
  };

  return {
    start,
    end,
    rows: runTimelineRows(log.state()),
    state: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    titleOf: (runId: string) => log.state().runs.get(runId)!.title!,
    shownRun: () => {
      const seq = replay.seqAt(state.time);
      const { selected } = state;
      if (shown?.seq !== seq || shown.selected !== selected)
        shown = { seq, selected, run: keepEqual(shown?.run, log.stateAt(seq).runs.get(selected)) };
      return shown.run;
    },
    pause,
    toggle: () => {
      if (state.playing) return pause();
      set({ time: state.time >= end ? start : state.time, playing: true });
      player.play();
    },
    step: (direction: "next" | "previous") => {
      pause();
      set({ time: replay.step(state.time, direction) ?? state.time });
    },
    seek: (time: number) => set({ time }),
    select: (next: string | null) => {
      if (next !== null && log.state().runs.has(next)) set({ selected: next });
    },
    setSpeed: ([next]: readonly string[]) => set({ speed: next! }),
  };
};

type ReplayView = ReturnType<typeof createReplayView>;

interface ViewProps {
  view: ReplayView;
}

function useView<T>({ subscribe }: ReplayView, read: () => T) {
  return useSyncExternalStore(subscribe, read, read);
}

function PlayButton({ view }: ViewProps) {
  const playing = useView(view, () => view.state().playing);
  return (
    <IconButton
      variant="solid"
      icon={playing ? pauseIcon : playIcon}
      aria-label={playing ? "Pause" : "Play"}
      onClick={view.toggle}
    />
  );
}

function Moment({ view }: ViewProps) {
  const time = useView(view, () => view.state().time);
  return (
    <Text>
      {clock.format(time)}, {formatElapsed(time - view.start, "en")} into the run
    </Text>
  );
}

function Speed({ view }: ViewProps) {
  const speed = useView(view, () => view.state().speed);
  return (
    <ToggleGroup
      aria-label="Speed"
      deselectable={false}
      value={[speed]}
      onValueChange={view.setSpeed}
    >
      <>
        {speeds.map(([value, label]) => (
          <Toggle key={value} variant="outline" size="sm" value={value}>
            {label}
          </Toggle>
        ))}
      </>
    </ToggleGroup>
  );
}

function Timeline({ view }: ViewProps) {
  const time = useView(view, () => view.state().time);
  const selected = useView(view, () => view.state().selected);
  return (
    <RunTimeline
      items={view.rows}
      start={view.start}
      end={view.end}
      time={time}
      onTimeChange={view.seek}
      value={selected}
      onValueChange={view.select}
    />
  );
}

function RunHeading({ view }: ViewProps) {
  const title = useView(view, () => view.titleOf(view.state().selected));
  const status = useView(view, () => view.shownRun()?.status);
  return (
    <Stack direction="row" align="center" justify="between" gap="3" wrap>
      <Heading level={2} size="md">
        {title}
      </Heading>
      {status && <AgentStatus status={status} />}
    </Stack>
  );
}

const Part = memo(function Part({ part }: { part: MessagePart }) {
  if (part.type !== "tool-call") return <span>{"text" in part ? part.text : ""}</span>;
  return (
    <ToolCall tool={part.tool} status={part.status}>
      {[part.input, part.output].filter(Boolean).join(" → ")}
    </ToolCall>
  );
});

const Said = memo(function Said({ message, author }: { message: ChatMessage; author: string }) {
  return (
    <Message from={message.from} author={author}>
      <Stack gap="2">
        <>
          {message.parts.map((part) => (
            <Part key={part.id} part={part} />
          ))}
        </>
      </Stack>
    </Message>
  );
});

function AtThisMoment({ run }: { run: RunState }) {
  const request = run.requests.find(({ closed }) => !closed)?.request;
  const plan = run.plans.at(-1);
  if (!request && !plan) return null;
  return (
    <aside aria-label="At this moment" style={{ flex: "1 1 16rem", minInlineSize: 0 }}>
      <Stack gap="4">
        {request && (
          <Stack gap="1">
            <Heading level={3} size="sm">
              Waiting for an answer
            </Heading>
            <Text>{request.title}</Text>
          </Stack>
        )}
        {plan && <Plan title="Plan" steps={plan.steps} />}
      </Stack>
    </aside>
  );
}

function RunDetails({ view }: ViewProps) {
  const run = useView(view, view.shownRun);
  if (!run)
    return (
      <Empty
        title="Not started yet"
        description="This run starts later. Move along the timeline to see it."
      />
    );
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem" }}>
      <div style={{ flex: "3 1 18rem", minInlineSize: 0 }}>
        <Stack gap="4">
          <>
            {run.messages.map((message) => (
              <Said
                key={message.id}
                message={message}
                author={message.from === "user" ? "Maya" : run.agentId!}
              />
            ))}
          </>
        </Stack>
      </div>
      <AtThisMoment run={run} />
    </div>
  );
}

function RunReplayBlock({ minutes, run }: { minutes: number; run: string }) {
  const [view] = useState(() => createReplayView(minutes, run));
  useEffect(() => view.pause, [view]);

  return (
    <main
      style={{
        boxSizing: "border-box",
        minBlockSize: "100dvh",
        padding: "1.25rem clamp(1rem, 3vw, 1.5rem)",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        fontFamily: "var(--culmen-font-family-text)",
      }}
    >
      <Stack gap="5">
        <Stack gap="1">
          <Heading level={1} size="lg">
            Move billing to the new API
          </Heading>
          <Text size="sm" tone="muted">
            Recorded on August 20, 2026
          </Text>
        </Stack>
        <Stack gap="3">
          <Stack direction="row" align="center" gap="3" wrap>
            <Stack direction="row" gap="1">
              <IconButton
                icon={skipPreviousIcon}
                aria-label="Previous change"
                onClick={() => view.step("previous")}
              />
              <PlayButton view={view} />
              <IconButton
                icon={skipNextIcon}
                aria-label="Next change"
                onClick={() => view.step("next")}
              />
            </Stack>
            <span style={{ flex: "1 1 10rem", fontVariantNumeric: "tabular-nums" }}>
              <Moment view={view} />
            </span>
            <Speed view={view} />
          </Stack>
          <Timeline view={view} />
        </Stack>
        <RunHeading view={view} />
        <RunDetails view={view} />
      </Stack>
    </main>
  );
}

const meta = {
  title: "Blocks/Run replay",
  parameters: {
    screenshot: { width: 1280, height: 800 },
    layout: "fullscreen",
    docs: { story: { height: "60rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WaitingForAPerson: Story = {
  parameters: { phoneHeight: 920 },
  render: () => <RunReplayBlock minutes={11} run="billing" />,
};

export const HelperAfterAFailure: Story = {
  render: () => <RunReplayBlock minutes={9.2} run="schema" />,
};
