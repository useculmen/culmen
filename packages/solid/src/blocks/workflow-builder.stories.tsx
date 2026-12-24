import "@culmen/css/app-shell.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/field.css";
import "@culmen/css/flow-canvas.css";
import "@culmen/css/heading.css";
import "@culmen/css/live-region.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import {
  databaseIcon,
  mailIcon,
  messageIcon,
  reasoningIcon,
  runIcon,
  triggerIcon,
} from "@culmen/icons";
import { createMemo, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { AppShell } from "../app-shell/app-shell.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/card.tsx";
import {
  FlowCanvas,
  type Flow,
  type FlowCanvasKind,
  type FlowNode,
} from "../flow-canvas/flow-canvas.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stack } from "../stack/stack.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";

interface Step extends FlowNode {
  settings: Record<string, string>;
}

interface Setting {
  id: string;
  label: string;
  missing: string;
  options?: readonly string[];
  long?: boolean;
}

interface StepKind extends FlowCanvasKind {
  settings: readonly Setting[];
}

const input = { id: "in", label: "In" };
const output = { id: "out", label: "Next" };

const kinds: readonly StepKind[] = [
  {
    id: "trigger",
    label: "Trigger",
    icon: triggerIcon,
    outputs: [{ ...output, most: 1 }],
    settings: [
      {
        id: "event",
        label: "Starts when",
        missing: "Choose what starts the workflow.",
        options: ["A ticket arrives", "A ticket is reopened", "Every morning at 9"],
      },
    ],
  },
  {
    id: "check",
    label: "Check",
    icon: reasoningIcon,
    inputs: [input],
    outputs: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
    settings: [{ id: "question", label: "Question", missing: "Write what to check." }],
  },
  {
    id: "find",
    label: "Find records",
    icon: databaseIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      {
        id: "table",
        label: "Look in",
        missing: "Choose where to look.",
        options: ["Customers", "Orders", "Tickets"],
      },
    ],
  },
  {
    id: "mail",
    label: "Send an email",
    icon: mailIcon,
    inputs: [input],
    outputs: [output],
    settings: [
      { id: "to", label: "To", missing: "Write who gets the email." },
      { id: "body", label: "Message", missing: "Write the message.", long: true },
    ],
  },
  {
    id: "message",
    label: "Post a message",
    icon: messageIcon,
    inputs: [input],
    settings: [
      {
        id: "channel",
        label: "Channel",
        missing: "Choose a channel.",
        options: ["Support", "On call", "Everyone"],
      },
    ],
  },
];

const start: Flow<Step> = {
  nodes: [
    {
      id: "new",
      kind: "trigger",
      label: "New ticket",
      x: 0,
      y: 96,
      settings: { event: "A ticket arrives" },
    },
    {
      id: "urgent",
      kind: "check",
      label: "Is it urgent?",
      x: 288,
      y: 96,
      settings: { question: "The customer cannot work, or money is at risk" },
    },
    {
      id: "team",
      kind: "message",
      label: "Tell the team",
      x: 576,
      y: 16,
      settings: { channel: "On call" },
    },
    {
      id: "reply",
      kind: "mail",
      label: "Send a reply",
      x: 576,
      y: 192,
      settings: { to: "The customer" },
    },
  ],
  links: [
    { id: "1", from: "new", output: "out", to: "urgent", input: "in" },
    { id: "2", from: "urgent", output: "yes", to: "team", input: "in" },
    { id: "3", from: "urgent", output: "no", to: "reply", input: "in" },
  ],
};

const kindOf = (step: Step) => kinds.find(({ id }) => id === step.kind)!;

const missingIn = (step: Step) =>
  kindOf(step).settings.filter(({ id }) => !step.settings[id]?.trim());

const stages = ({ nodes, links }: Flow<Step>) => {
  const reached = new Set<string>();
  const found: string[][] = [];
  let stage = nodes.filter(({ kind }) => kind === "trigger").map(({ id }) => id);
  while (stage.length > 0) {
    found.push(stage);
    for (const id of stage) reached.add(id);
    const next = links
      .filter(({ from, output: way }) => stage.includes(from) && way !== "no")
      .map(({ to }) => to);
    stage = [...new Set(next)].filter((id) => !reached.has(id));
  }
  return found;
};

const stageTime = 900;

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function StepBadge(props: { step: Step; stages: readonly string[][] | undefined; at: number }) {
  const stage = createMemo(
    () => props.stages?.findIndex((ids) => ids.includes(props.step.id)) ?? -1,
  );
  return (
    <Show
      when={props.stages}
      fallback={
        <Show when={missingIn(props.step).length > 0}>
          <Badge variant="warning">Not set up</Badge>
        </Show>
      }
    >
      <Show when={stage() >= 0} fallback={<Badge>Skipped</Badge>}>
        <Show when={stage() <= props.at} fallback={<Badge>Not started</Badge>}>
          <Badge variant={stage() < props.at ? "success" : "accent"}>
            {stage() < props.at ? "Done" : "Running"}
          </Badge>
        </Show>
      </Show>
    </Show>
  );
}

function StepSettings(props: {
  step: Step;
  showsMissing: boolean;
  onChange: (change: Partial<Step>) => void;
}) {
  const kind = createMemo(() => kindOf(props.step));
  const [name, setName] = createSignal(untrack(() => props.step.label));
  const set = (id: string, value: string | null) =>
    props.onChange({ settings: { ...props.step.settings, [id]: value ?? "" } });
  return (
    <Stack gap="4">
      <Stack gap="1">
        <Heading level={2} size="md">
          {props.step.label}
        </Heading>
        <Text size="sm" tone="muted">
          {kind().label}
        </Text>
      </Stack>
      <TextField
        label="Name"
        value={name()}
        description={name().trim() ? undefined : `Shown as ${kind().label}.`}
        onValueChange={(label) => {
          setName(label);
          props.onChange({ label: label.trim() || kind().label });
        }}
      />
      <For each={kind().settings}>
        {(setting) => {
          const value = () => props.step.settings[setting.id] ?? "";
          const isMissing = () => props.showsMissing && !value().trim();
          const field = () => ({
            label: setting.label,
            value: value(),
            invalid: isMissing(),
            ...(isMissing() && { error: setting.missing }),
          });
          return (
            <Show
              when={setting.options}
              fallback={
                <Show
                  when={setting.long}
                  fallback={
                    <TextField {...field()} onValueChange={(next) => set(setting.id, next)} />
                  }
                >
                  <TextArea {...field()} grow onValueChange={(next) => set(setting.id, next)} />
                </Show>
              }
            >
              {(options) => (
                <NativeSelect
                  {...field()}
                  placeholder="Choose"
                  items={options().map((option) => ({ value: option, label: option }))}
                  onValueChange={(next) => set(setting.id, next)}
                />
              )}
            </Show>
          );
        }}
      </For>
    </Stack>
  );
}

function WorkflowBuilder(props: { chosen?: string; ran?: boolean }) {
  const initial = untrack(() => ({ chosen: props.chosen, ran: props.ran }));
  const [flow, setFlow] = createSignal<Flow<Step>>(start);
  const [selected, setSelected] = createSignal<string[]>(initial.chosen ? [initial.chosen] : []);
  const [published, setPublished] = createSignal<Flow<Step> | null>(null);
  const [showsMissing, setShowsMissing] = createSignal(false);
  const [run, setRun] = createSignal<string[][] | undefined>(
    initial.ran ? stages(start) : undefined,
  );
  const [at, setAt] = createSignal(initial.ran ? stages(start).length : 0);
  const [said, setSaid] = createSignal("");
  let timer: ReturnType<typeof setInterval> | undefined;
  let panel!: HTMLElement;

  const chosen = createMemo(() => {
    const [id, ...others] = selected();
    return others.length === 0 ? flow().nodes.find((node) => node.id === id) : undefined;
  });
  const isRunning = createMemo(() => at() < (run()?.length ?? 0));
  const isLive = createMemo(() => published() === flow());

  const stop = () => clearInterval(timer);
  onCleanup(stop);

  const change = (next: Flow<Step>, isOnlyMoved = false) => {
    setFlow(next);
    if (isOnlyMoved) return;
    setSaid(isRunning() ? "The test run stopped because the workflow changed" : "");
    stop();
    setRun(undefined);
  };

  const changeStep = (id: string, made: Partial<Step>) => {
    const { nodes, links } = flow();
    change({ nodes: nodes.map((node) => (node.id === id ? { ...node, ...made } : node)), links });
  };

  const test = () => {
    const found = stages(flow());
    stop();
    setRun(found);
    setAt(0);
    setSaid("The test run has started");
    let done = 0;
    timer = setInterval(() => {
      done += 1;
      setAt(done);
      if (done < found.length) return;
      stop();
      setSaid(`The test run is done. ${plural(found.flat().length, "step", "steps")} ran.`);
    }, stageTime);
  };

  const publish = () => {
    const unfinished = flow().nodes.filter((node) => missingIn(node).length > 0);
    const [first] = unfinished;
    if (!first) {
      setPublished(flow());
      setShowsMissing(false);
      setSaid("The workflow is live");
      return;
    }
    setShowsMissing(true);
    setSelected([first.id]);
    setSaid(`${plural(unfinished.length, "step is", "steps are")} not set up`);
    requestAnimationFrame(() => panel.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  return (
    <AppShell.Root>
      <div
        style={{
          "inline-size": "min(78rem, 100%)",
          "box-sizing": "border-box",
          padding: "var(--culmen-space-4)",
        }}
      >
        <AppShell.Main>
          <Stack gap="4">
            <Stack as="header" direction="row" align="center" justify="between" gap="4" wrap>
              <Stack direction="row" align="center" gap="3" wrap>
                <Heading level={1} size="xl">
                  Answer new tickets
                </Heading>
                <Badge variant={isLive() ? "success" : "neutral"}>
                  {isLive() ? "Live" : published() ? "Changes not live" : "Draft"}
                </Badge>
              </Stack>
              <Stack direction="row" gap="2">
                <Button
                  variant="outline"
                  startIcon={runIcon}
                  loading={isRunning()}
                  disabled={flow().nodes.length === 0}
                  onClick={test}
                >
                  Test run
                </Button>
                <Button disabled={flow().nodes.length === 0} onClick={publish}>
                  Publish
                </Button>
              </Stack>
            </Stack>
            <div style={{ display: "flex", "flex-wrap": "wrap", gap: "var(--culmen-space-4)" }}>
              <FlowCanvas
                aria-label="Steps of the workflow"
                style={{
                  flex: "999 1 min(100%, 34rem)",
                  "block-size": "clamp(20rem, 70vh, 34rem)",
                }}
                kinds={kinds}
                flow={flow()}
                onFlowChange={(next, { change: { nodes, links } }) =>
                  change(next, links.length === 0 && nodes.every(({ type }) => type === "changed"))
                }
                selection={selected()}
                onSelectionChange={setSelected}
                createNode={(node) => ({ ...node, settings: {} })}
              >
                {(step) => <StepBadge step={step} stages={run()} at={at()} />}
              </FlowCanvas>
              <Card.Root
                ref={(element: HTMLElement) => (panel = element)}
                role="region"
                aria-label="Step settings"
                style={{ flex: "1 1 min(100%, 18rem)", "align-self": "start" }}
              >
                <Show
                  when={chosen()?.id}
                  keyed
                  fallback={<Text tone="muted">Choose a step to see its settings.</Text>}
                >
                  {(id) => (
                    <Show when={chosen()}>
                      {(step) => (
                        <StepSettings
                          step={step()}
                          showsMissing={showsMissing()}
                          onChange={(made) => changeStep(id, made)}
                        />
                      )}
                    </Show>
                  )}
                </Show>
              </Card.Root>
            </div>
          </Stack>
        </AppShell.Main>
        <LiveRegion>{said()}</LiveRegion>
      </div>
    </AppShell.Root>
  );
}

const meta = {
  title: "Blocks/Workflow builder",
  parameters: {
    screenshot: { width: 1280, height: 720 },
    layout: "fullscreen",
    docs: { story: { height: "46rem" } },
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const WorkflowDraft: Story = {
  parameters: { phoneHeight: 1240 },
  render: () => <WorkflowBuilder chosen="reply" />,
};

export const WorkflowTested: Story = { render: () => <WorkflowBuilder ran /> };
