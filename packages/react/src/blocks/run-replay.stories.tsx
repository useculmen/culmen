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
import { minute, recordRun } from "@culmen/conformance/samples/recorded-run";
import { formatElapsed, keepEqual, type ChatMessage, type MessagePart } from "@culmen/core";
import {
  createRunPlayer,
  createRunReplay,
  runTimelineRows,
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
