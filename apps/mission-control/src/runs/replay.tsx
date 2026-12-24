import "@culmen/css/empty.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/native-select.css";
import "@culmen/css/plan.css";
import "@culmen/css/run-timeline.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/visually-hidden.css";
import {
  createRunPlayer,
  createRunReplay,
  runTimelineRows,
  type RunState,
} from "@culmen/core/engines/runs";
import { pauseIcon, playIcon, skipNextIcon, skipPreviousIcon } from "@culmen/icons";
import { Empty } from "@culmen/solid/empty";
import { IconButton } from "@culmen/solid/icon-button";
import { NativeSelect } from "@culmen/solid/native-select";
import { Plan } from "@culmen/solid/plan";
import { RunTimeline } from "@culmen/solid/run-timeline";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { createMemo, createSignal, onCleanup, Show, useContext } from "solid-js";
import { showTime } from "../fleet/format.ts";
import { FleetContext } from "../fleet/fleet.ts";
import { Work } from "./work.tsx";

const speeds = [
  { value: "1", label: "1×" },
  { value: "10", label: "10×" },
  { value: "60", label: "60×" },
];

const longestGap = 60_000;

const topOf = (runs: ReadonlyMap<string, RunState>, id: string): string => {
  const parentId = runs.get(id)?.parentId;
  return parentId && runs.has(parentId) ? topOf(runs, parentId) : id;
};

export function Replay(props: { runId: string; onOpen: (runId: string) => void }) {
  const fleet = useContext(FleetContext);
  const top = createMemo(() => topOf(fleet.state().runs, props.runId));
  const events = createMemo(() => {
    const { runs } = fleet.state();
    return fleet.log.events().filter(({ runId }) => topOf(runs, runId) === top());
  });
  const replay = createRunReplay({ events, stateAt: fleet.log.stateAt });
  const range = createMemo(() => {
    events();
    return replay.range()!;
  });
  const start = () => range().start;
  const end = () => range().end;
  const rows = createMemo(() => runTimelineRows(fleet.state()).filter(({ id }) => id === top()));
  const [chosen, setTime] = createSignal<number | null>(null);
  const [isPlaying, setPlaying] = createSignal(false);
  const [speed, setSpeed] = createSignal("10");
  const time = () => Math.min(Math.max(chosen() ?? end(), start()), end());
  const run = createMemo(() => fleet.log.stateAt(replay.seqAt(time())).runs.get(props.runId));

  const pause = () => {
    player.pause();
    setPlaying(false);
  };
  const player = createRunPlayer(replay, {
    time,
    speed: () => Number(speed()),
    longestGap,
    onTime: (next) => {
      setTime(next);
      if (next >= end()) pause();
    },
    onEnd: () => setPlaying(false),
  });
  onCleanup(player.pause);
  const play = () => {
    if (time() >= end()) setTime(start());
    setPlaying(true);
    player.play();
  };
  const step = (direction: "next" | "previous") => {
    pause();
    setTime(replay.step(time(), direction) ?? time());
  };

  return (
    <Stack gap="4">
      <Stack direction="row" align="center" gap="2" wrap>
        <IconButton
          icon={skipPreviousIcon}
          variant="ghost"
          aria-label="Previous change"
          onClick={() => step("previous")}
        />
        <IconButton
          icon={isPlaying() ? pauseIcon : playIcon}
          variant="solid"
          aria-label={isPlaying() ? "Pause the replay" : "Play the replay"}
          onClick={() => (isPlaying() ? pause() : play())}
        />
        <IconButton
          icon={skipNextIcon}
          variant="ghost"
          aria-label="Next change"
          onClick={() => step("next")}
        />
        <Text class="grow">{showTime(time())}</Text>
        <NativeSelect
          label={<VisuallyHidden>Speed</VisuallyHidden>}
          size="sm"
          items={speeds}
          value={speed()}
          onValueChange={setSpeed}
        />
      </Stack>
      <RunTimeline
        items={rows()}
        start={start()}
        end={end()}
        time={time()}
        onTimeChange={(next) => {
          pause();
          setTime(next);
        }}
        value={props.runId}
        onValueChange={(id) => {
          if (id && fleet.find(id)) props.onOpen(id);
        }}
      />
      <Show
        when={run()}
        fallback={
          <Empty
            title="Not started yet"
            description="This run starts later. Move along the timeline to see it."
          />
        }
      >
        {(then) => (
          <Stack gap="4">
            <Show when={then().plans.at(-1)}>
              {(plan) => <Plan title="Plan" steps={plan().steps} />}
            </Show>
            <Work run={then()} />
          </Stack>
        )}
      </Show>
    </Stack>
  );
}
