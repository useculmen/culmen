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
  type ChatMessage,
  type MessagePart,
  type PlanStepStatus,
  type ToolCallState,
} from "@culmen/core";
import {
  createRunLog,
  createRunPlayer,
  createRunReplay,
  runTimelineRows,
  type Actor,
  type ReportedEvent,
} from "@culmen/core/engines/runs";
import { pauseIcon, playIcon, skipNextIcon, skipPreviousIcon } from "@culmen/icons";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AgentStatus } from "../agent-status/agent-status.tsx";
import { Empty } from "../empty/empty.tsx";
import { Heading } from "../heading/heading.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Message } from "../message/message.tsx";
import { Plan } from "../plan/plan.tsx";
import { RunTimeline } from "../run-timeline/run-timeline.tsx";
import { Stack } from "../stack/stack.tsx";
import { withIcons } from "../story-support/icons.tsx";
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
    (minutes: number, state: ToolCallState, output?: string) =>
      part(minutes, runId, messageId, {
        type: "tool-call",
        id,
        tool,
        state,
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
  plan(1.5, "active", "pending", "pending");

  report(3, "schema", {
    type: "run.started",
    parentId: "billing",
    agentId: "Schema helper",
    title: "Copy the invoice table",
  });
  say(3, "schema", "read", "Reading the table before I copy it.");
  const read = call("schema", "read", "read-schema", "read_schema", "table: invoices");
  read(3.6, "running");
  read(4.1, "succeeded", "14 columns, 48,210 rows");
  const copy = call("schema", "read", "copy-rows", "copy_rows", "rows: all");
  copy(4.4, "running");
  copy(8, "failed", "The connection closed after 31,000 rows");
  report(8, "schema", { type: "run.state", state: "error", reason: "The connection closed" });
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
  key(9.5, "awaiting-approval");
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
  report(9.5, "billing", { type: "run.state", state: "waiting" });
  log.decide(maya, {
    ...base("billing", 12.2),
    type: "request.closed",
    requestId: "key",
    how: "answered",
    answer: { kind: "approval", decision: "approve" },
  });
  report(12.2, "billing", { type: "run.state", state: "working" });
  key(12.2, "running");
  key(12.6, "succeeded", "Created");

  batches(14.6, "succeeded", "17,210 rows");
  report(14.6, "schema", { type: "run.state", state: "done" });
  plan(14.6, "done", "active", "pending");
  report(15, "tests", {
    type: "run.started",
    parentId: "billing",
    agentId: "Test helper",
    title: "Compare the totals",
  });
  say(15, "tests", "compare", "I compare the totals of each month in both tables.");
  const compare = call("tests", "compare", "sum", "compare_totals", "months: 14");
  compare(15.6, "running");
  compare(19.4, "succeeded", "All 14 months match");
  report(19.4, "tests", { type: "run.state", state: "done" });
  plan(19.4, "done", "done", "active");
  say(19.8, "billing", "switch", "All totals match. I switch the reads to the new API.");
  plan(22, "done", "done", "done");
  say(22, "billing", "end", "Billing now reads from the new API. All 48,210 invoices are there.");
  report(24, "billing", { type: "run.state", state: "done" });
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

function RunReplayBlock(props: { minutes: number; run: string }) {
  const log = recordRun();
  const replay = createRunReplay(log);
  const { start, end } = replay.range()!;
  const rows = runTimelineRows(log.state());
  const [time, setTime] = createSignal(untrack(() => start + props.minutes * minute));
  const [selected, setSelected] = createSignal(untrack(() => props.run));
  const [playing, setPlaying] = createSignal(false);
  const [speed, setSpeed] = createSignal("60");
  const seq = createMemo(() => replay.seqAt(time()));
  const state = createMemo(() => log.stateAt(seq()));
  const runId = () => (state().runs.has(selected()) ? selected() : undefined);
  const run = createMemo(() => state().runs.get(selected()));
  const title = () => log.state().runs.get(selected())!.title!;
  const openRequest = () => run()?.requests.find(({ closed }) => !closed)?.request;

  const player = createRunPlayer(replay, {
    time,
    onTime: setTime,
    speed: () => Number(speed()),
    longestGap: 2 * minute,
    onEnd: () => setPlaying(false),
  });
  onCleanup(player.pause);
  const pause = () => {
    player.pause();
    setPlaying(false);
  };
  const toggle = () => {
    if (playing()) return pause();
    if (time() >= end) setTime(start);
    setPlaying(true);
    player.play();
  };
  const step = (direction: "next" | "previous") => {
    pause();
    setTime(replay.step(time(), direction) ?? time());
  };

  return (
    <main
      style={{
        "box-sizing": "border-box",
        "min-block-size": "100dvh",
        padding: "1.25rem clamp(1rem, 3vw, 1.5rem)",
        background: "var(--culmen-color-bg-canvas)",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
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
                onClick={() => step("previous")}
              />
              <IconButton
                variant="solid"
                icon={playing() ? pauseIcon : playIcon}
                aria-label={playing() ? "Pause" : "Play"}
                onClick={toggle}
              />
              <IconButton
                icon={skipNextIcon}
                aria-label="Next change"
                onClick={() => step("next")}
              />
            </Stack>
            <span style={{ flex: "1 1 10rem", "font-variant-numeric": "tabular-nums" }}>
              <Text>
                {clock.format(time())}, {formatElapsed(time() - start, "en")} into the run
              </Text>
            </span>
            <ToggleGroup
              aria-label="Speed"
              deselectable={false}
              value={[speed()]}
              onValueChange={([next]) => setSpeed(next!)}
            >
              <For each={speeds}>
                {([value, label]) => (
                  <Toggle variant="outline" size="sm" value={value}>
                    {label}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
          </Stack>
          <RunTimeline
            items={rows}
            start={start}
            end={end}
            time={time()}
            onTimeChange={setTime}
            value={selected()}
            onValueChange={(next) => {
              if (next !== null && log.state().runs.has(next)) setSelected(next);
            }}
          />
        </Stack>
        <Stack direction="row" align="center" justify="between" gap="3" wrap>
          <Heading level={2} size="md">
            {title()}
          </Heading>
          <Show when={run()}>{(shown) => <AgentStatus state={shown().status} />}</Show>
        </Stack>
        <Show
          when={runId()}
          fallback={
            <Empty
              title="Not started yet"
              description="This run starts later. Move along the timeline to see it."
            />
          }
        >
          <div style={{ display: "flex", "flex-wrap": "wrap", gap: "1.5rem" }}>
            <div style={{ flex: "3 1 18rem", "min-inline-size": 0 }}>
              <Stack gap="4">
                <For each={run()!.messages} keyed={(message) => message.id}>
                  {(message) => (
                    <Message
                      from={message().from}
                      author={message().from === "user" ? "Maya" : run()!.agentId!}
                    >
                      <Stack gap="2">
                        <For each={message().parts} keyed={(part) => part.id}>
                          {(part) => {
                            const tool = createMemo(() => {
                              const given = part();
                              return given.type === "tool-call" ? given : undefined;
                            });
                            const text = () => {
                              const given = part();
                              return given.type === "tool-call" ? "" : given.text;
                            };
                            return (
                              <Show when={tool()} fallback={<span>{text()}</span>}>
                                {(called) => (
                                  <ToolCall tool={called().tool} state={called().state}>
                                    {[called().input, called().output].filter(Boolean).join(" → ")}
                                  </ToolCall>
                                )}
                              </Show>
                            );
                          }}
                        </For>
                      </Stack>
                    </Message>
                  )}
                </For>
              </Stack>
            </div>
            <Show when={openRequest() ?? run()!.plans.at(-1)}>
              <aside
                aria-label="At this moment"
                style={{ flex: "1 1 16rem", "min-inline-size": 0 }}
              >
                <Stack gap="4">
                  <Show when={openRequest()}>
                    {(request) => (
                      <Stack gap="1">
                        <Heading level={3} size="sm">
                          Waiting for an answer
                        </Heading>
                        <Text>{request().title}</Text>
                      </Stack>
                    )}
                  </Show>
                  <Show when={run()!.plans.at(-1)}>
                    {(plan) => <Plan title="Plan" steps={plan().steps} />}
                  </Show>
                </Stack>
              </aside>
            </Show>
          </div>
        </Show>
      </Stack>
    </main>
  );
}

const meta = {
  title: "Blocks/Run replay",
  decorators: [withIcons],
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
