import "@culmen/css/activity-log.css";
import "@culmen/css/agent-status.css";
import "@culmen/css/alert.css";
import "@culmen/css/alert-dialog.css";
import "@culmen/css/button.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/plan.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/usage-budget.css";
import {
  isRunEnded,
  usageRow,
  type RunCommand,
  type RunRequest,
  type RunState,
} from "@culmen/core/engines/runs";
import { pauseIcon, playIcon } from "@culmen/icons";
import { ActivityLog } from "@culmen/solid/activity-log";
import { AgentStatus } from "@culmen/solid/agent-status";
import { Alert } from "@culmen/solid/alert";
import { AlertDialog } from "@culmen/solid/alert-dialog";
import { Button } from "@culmen/solid/button";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { Plan } from "@culmen/solid/plan";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { Toggle } from "@culmen/solid/toggle";
import { ToggleGroup } from "@culmen/solid/toggle-group";
import { UsageBudget } from "@culmen/solid/usage-budget";
import { createMemo, flush, Show, useContext } from "solid-js";
import { showTime } from "../fleet/format.ts";
import { FleetContext } from "../fleet/fleet.ts";
import { activityOf } from "./activity.ts";
import { Replay } from "./replay.tsx";
import { isPlan, OpenRequest } from "./request.tsx";
import { Work } from "./work.tsx";

const budget = { limit: 5, currency: "USD" };

const names: Record<RunCommand["type"], string> = {
  answer: "your answer",
  comment: "your comment",
  pause: "the pause",
  resume: "the resume",
  cancel: "the cancel",
  "take-over": "the takeover",
  "give-back": "the handover",
};

const list = new Intl.ListFormat("en-US");

const listed = (commands: readonly RunCommand[]) =>
  list.format(new Set(commands.map(({ type }) => names[type])));

export const runHeading = "run-heading";

export function RunPage(props: {
  run: RunState;
  request: RunRequest | undefined;
  isReplay: boolean;
  onReplayChange: (isReplay: boolean) => void;
  onOpen: (runId: string) => void;
  onClose: () => void;
}) {
  const fleet = useContext(FleetContext);
  let heading!: HTMLHeadingElement;
  const activity = createMemo(() => {
    fleet.state();
    return activityOf(fleet.log.events(), props.run.id);
  });
  const plan = () => props.run.plans.at(-1);
  const isPaused = () => props.run.status === "paused";
  const canPause = () =>
    isPaused()
      ? fleet.supports("resume")
      : props.run.status === "running" && fleet.supports("pause");
  const unsent = () => (isRunEnded(props.run.status) ? [] : fleet.unsent(props.run.id));
  const focusHeading = () => {
    flush();
    heading.focus();
  };
  return (
    <article class="run" aria-labelledby={runHeading}>
      <Stack direction="row" align="center" gap="3" wrap>
        <Stack class="grow" gap="1">
          <Heading
            ref={(element: HTMLHeadingElement) => (heading = element)}
            id={runHeading}
            level={2}
            size="lg"
            tabindex="-1"
          >
            {props.run.title}
          </Heading>
          <Text size="sm" tone="muted">
            {`${props.run.agentId}, started at ${showTime(props.run.startedAt)}`}
          </Text>
        </Stack>
        <AgentStatus status={props.run.status} />
        <IconButton
          icon="close"
          variant="ghost"
          aria-label="Close the run"
          onClick={props.onClose}
        />
      </Stack>
      <Stack direction="row" align="center" gap="2" wrap>
        <ToggleGroup
          class="grow"
          aria-label="Show"
          deselectable={false}
          value={[props.isReplay ? "replay" : "now"]}
          onValueChange={([next]: string[]) => props.onReplayChange(next === "replay")}
        >
          <Toggle variant="outline" size="sm" value="now">
            Now
          </Toggle>
          <Toggle variant="outline" size="sm" value="replay">
            Replay
          </Toggle>
        </ToggleGroup>
        <Show when={canPause()}>
          <Button
            variant="outline"
            size="sm"
            startIcon={isPaused() ? playIcon : pauseIcon}
            onClick={() =>
              fleet.send({ runId: props.run.id, type: isPaused() ? "resume" : "pause" })
            }
          >
            {isPaused() ? "Resume" : "Pause"}
          </Button>
        </Show>
        <Show when={!isRunEnded(props.run.status) && fleet.supports("cancel")}>
          <AlertDialog.Root>
            <AlertDialog.Trigger variant="outline" size="sm" danger>
              Cancel run
            </AlertDialog.Trigger>
            <AlertDialog.Content
              finalFocus={() => (isRunEnded(props.run.status) ? heading : undefined)}
            >
              <AlertDialog.Title>Cancel this run?</AlertDialog.Title>
              <AlertDialog.Description>
                {`${props.run.agentId} stops, and so do its helpers. What they changed stays.`}
              </AlertDialog.Description>
              <AlertDialog.Actions>
                <AlertDialog.Close variant="outline">Keep going</AlertDialog.Close>
                <AlertDialog.Close
                  danger
                  onClick={() => fleet.send({ runId: props.run.id, type: "cancel" })}
                >
                  Cancel run
                </AlertDialog.Close>
              </AlertDialog.Actions>
            </AlertDialog.Content>
          </AlertDialog.Root>
        </Show>
      </Stack>
      <div role="alert">
        <Show when={unsent().length > 0}>
          <Alert
            variant="danger"
            title={`${props.run.agentId} did not get ${listed(unsent())}`}
            description="Check your connection, then send it again."
            actions={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  for (const command of unsent()) fleet.send(command);
                  focusHeading();
                }}
              >
                Send again
              </Button>
            }
          />
        </Show>
      </div>
      <Show when={!props.isReplay} fallback={<Replay runId={props.run.id} onOpen={props.onOpen} />}>
        <div class="columns">
          <Stack gap="4">
            <Show when={props.request?.id} keyed>
              <OpenRequest run={props.run} request={props.request!} onAnswered={focusHeading} />
            </Show>
            <Work run={props.run} />
          </Stack>
          <Stack as="aside" gap="5" aria-label="About this run">
            <Show when={!isPlan(props.request) && plan()}>
              {(current) => <Plan title="Plan" steps={current().steps} />}
            </Show>
            <UsageBudget label="Spent" {...usageRow(fleet.state(), props.run.id, budget)} />
            <Stack gap="2">
              <Heading level={3} size="sm">
                Activity
              </Heading>
              <ActivityLog aria-label="Run activity" entries={activity()} />
            </Stack>
          </Stack>
        </div>
      </Show>
    </article>
  );
}
