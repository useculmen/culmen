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
  kindOf,
  kinds,
  missingIn,
  plural,
  stages,
  stageTime,
  start,
  type Setting,
  type Step,
} from "@culmen/conformance/samples/workflow-builder";
import type { Flow, FlowChangeDetails, FlowNode } from "@culmen/core/engines/canvas";
import { runIcon } from "@culmen/icons";
import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppShell } from "../app-shell/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Card } from "../card/index.ts";
import { FlowCanvas } from "../flow-canvas/flow-canvas.tsx";
import { Heading } from "../heading/heading.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stack } from "../stack/stack.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { Text } from "../text/text.tsx";
import { createScreenStore, useScreen } from "./screen-store.ts";

interface WorkflowState {
  flow: Flow<Step>;
  selected: string[];
  published: Flow<Step> | null;
  showsMissing: boolean;
  run: string[][] | null;
  at: number;
  said: string;
}

interface WorkflowOptions {
  chosen?: string;
  ran?: boolean;
}

const stepBadges = {
  unset: { variant: "warning", children: "Not set up" },
  skipped: { children: "Skipped" },
  waiting: { children: "Not started" },
  running: { variant: "accent", children: "Running" },
  done: { variant: "success", children: "Done" },
} as const;

const createWorkflow = ({ chosen, ran }: WorkflowOptions) => {
  const { get, set, subscribe } = createScreenStore<WorkflowState>({
    flow: start,
    selected: chosen === undefined ? [] : [chosen],
    published: null,
    showsMissing: false,
    run: ran ? stages(start) : null,
    at: ran ? stages(start).length : 0,
    said: "",
  });
  let timer: ReturnType<typeof setInterval> | undefined;
  let panel: HTMLElement | null = null;

  const step = (id: string) => get().flow.nodes.find((node) => node.id === id);
  const isRunning = () => get().at < (get().run?.length ?? 0);
  const stop = () => clearInterval(timer);

  const change = (flow: Flow<Step>, isOnlyMoved = false) => {
    if (isOnlyMoved) return set({ flow });
    const said = isRunning() ? "The test run stopped because the workflow changed" : "";
    stop();
    set({ flow, said, run: null });
  };

  const changeStep = (id: string, made: Partial<Step>) => {
    const { nodes, links } = get().flow;
    change({ nodes: nodes.map((node) => (node.id === id ? { ...node, ...made } : node)), links });
  };

  return {
    get,
    subscribe,
    step,
    isRunning,
    stop,
    attachPanel: (element: HTMLElement | null) => {
      panel = element;
    },
    isEmpty: () => get().flow.nodes.length === 0,
    chosenId: () => {
      const [id, ...others] = get().selected;
      return id !== undefined && others.length === 0 && step(id) ? id : undefined;
    },
    badge: (id: string): keyof typeof stepBadges | null => {
      const { run, at } = get();
      if (!run) {
        const shown = step(id);
        return shown && missingIn(shown).length > 0 ? "unset" : null;
      }
      const stage = run.findIndex((ids) => ids.includes(id));
      if (stage < 0) return "skipped";
      if (stage > at) return "waiting";
      return stage < at ? "done" : "running";
    },
    select: (selected: string[]) => set({ selected }),
    changeFlow: (
      flow: Flow<Step>,
      { change: { nodes, links } }: Pick<FlowChangeDetails<Step>, "change">,
    ) => change(flow, links.length === 0 && nodes.every(({ type }) => type === "changed")),
    rename: (id: string, label: string) => changeStep(id, { label }),
    setUp: (id: string, setting: string, value: string) =>
      changeStep(id, { settings: { ...step(id)!.settings, [setting]: value } }),
    test: () => {
      const run = stages(get().flow);
      stop();
      set({ run, at: 0, said: "The test run has started" });
      let done = 0;
      timer = setInterval(() => {
        done += 1;
        set({ at: done });
        if (done < run.length) return;
        stop();
        set({
          said: `The test run is done. ${plural(run.flat().length, "step", "steps")} ran.`,
        });
      }, stageTime);
    },
    publish: () => {
      const { flow } = get();
      const unfinished = flow.nodes.filter((node) => missingIn(node).length > 0);
      const [first] = unfinished;
      if (!first)
        return set({ published: flow, showsMissing: false, said: "The workflow is live" });
      set({
        showsMissing: true,
        selected: [first.id],
        said: `${plural(unfinished.length, "step is", "steps are")} not set up`,
      });
      requestAnimationFrame(() =>
        panel?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    },
  };
};

interface WorkflowProps {
  workflow: ReturnType<typeof createWorkflow>;
}

interface StepProps extends WorkflowProps {
  id: string;
}

function StepBadge({ workflow, id }: StepProps) {
  const badge = useScreen(workflow, () => workflow.badge(id));
  return badge && <Badge {...stepBadges[badge]} />;
}

function StepHeading({ workflow, id, kind }: StepProps & { kind: string }) {
  const label = useScreen(workflow, () => workflow.step(id)?.label);
  return (
    <Stack gap="1">
      <Heading level={2} size="md">
        {label}
      </Heading>
      <Text size="sm" tone="muted">
        {kind}
      </Text>
    </Stack>
  );
}

function StepName({ workflow, id, kind }: StepProps & { kind: string }) {
  const [name, setName] = useState(() => workflow.step(id)!.label);
  return (
    <TextField
      label="Name"
      value={name}
      description={name.trim() ? undefined : `Shown as ${kind}.`}
      onValueChange={(label) => {
        setName(label);
        workflow.rename(id, label.trim() || kind);
      }}
    />
  );
}

function StepSetting({ workflow, id, setting }: StepProps & { setting: Setting }) {
  const value = useScreen(workflow, () => workflow.step(id)?.settings[setting.id] ?? "");
  const showsMissing = useScreen(workflow, () => workflow.get().showsMissing);
  const isMissing = showsMissing && !value.trim();
  const field = {
    label: setting.label,
    value,
    invalid: isMissing,
    error: isMissing ? setting.missing : undefined,
    onValueChange: (next: string) => workflow.setUp(id, setting.id, next),
  };
  if (setting.options)
    return (
      <NativeSelect
        {...field}
        placeholder="Choose"
        items={setting.options.map((option) => ({ value: option, label: option }))}
      />
    );
  return setting.long ? <TextArea {...field} grow /> : <TextField {...field} />;
}

function StepSettings({ workflow, id }: StepProps) {
  const [{ label, settings }] = useState(() => kindOf(workflow.step(id)!));
  return (
    <Stack gap="4">
      <StepHeading workflow={workflow} id={id} kind={label} />
      <StepName workflow={workflow} id={id} kind={label} />
      <>
        {settings.map((setting) => (
          <StepSetting key={setting.id} workflow={workflow} id={id} setting={setting} />
        ))}
      </>
    </Stack>
  );
}

function ChosenStep({ workflow }: WorkflowProps) {
  const id = useScreen(workflow, workflow.chosenId);
  return id === undefined ? (
    <Text tone="muted">Choose a step to see its settings.</Text>
  ) : (
    <StepSettings key={id} workflow={workflow} id={id} />
  );
}

function PublishStatus({ workflow }: WorkflowProps) {
  const status = useScreen(workflow, () => {
    const { published, flow } = workflow.get();
    if (published === flow) return "Live";
    return published ? "Changes not live" : "Draft";
  });
  return <Badge variant={status === "Live" ? "success" : "neutral"}>{status}</Badge>;
}

function RunActions({ workflow }: WorkflowProps) {
  const isRunning = useScreen(workflow, workflow.isRunning);
  const isEmpty = useScreen(workflow, workflow.isEmpty);
  return (
    <Stack direction="row" gap="2">
      <Button
        variant="outline"
        startIcon={runIcon}
        loading={isRunning}
        disabled={isEmpty}
        onClick={workflow.test}
      >
        Test run
      </Button>
      <Button disabled={isEmpty} onClick={workflow.publish}>
        Publish
      </Button>
    </Stack>
  );
}

const canvasSize = {
  flex: "999 1 min(100%, 34rem)",
  blockSize: "clamp(20rem, 70vh, 34rem)",
};

const createStep = (node: FlowNode): Step => ({ ...node, settings: {} });

function Steps({ workflow }: WorkflowProps) {
  const flow = useScreen(workflow, () => workflow.get().flow);
  const selected = useScreen(workflow, () => workflow.get().selected);
  const [badgeOf] = useState(() => ({ id }: Step) => <StepBadge workflow={workflow} id={id} />);
  return (
    <FlowCanvas
      aria-label="Steps of the workflow"
      style={canvasSize}
      kinds={kinds}
      flow={flow}
      onFlowChange={workflow.changeFlow}
      selection={selected}
      onSelectionChange={workflow.select}
      createNode={createStep}
    >
      {badgeOf}
    </FlowCanvas>
  );
}

function Said({ workflow }: WorkflowProps) {
  return <LiveRegion>{useScreen(workflow, () => workflow.get().said)}</LiveRegion>;
}

function WorkflowBuilder(options: WorkflowOptions) {
  const [workflow] = useState(() => createWorkflow(options));
  useEffect(() => workflow.stop, [workflow]);

  return (
    <AppShell.Root>
      <div
        style={{
          inlineSize: "min(78rem, 100%)",
          boxSizing: "border-box",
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
                <PublishStatus workflow={workflow} />
              </Stack>
              <RunActions workflow={workflow} />
            </Stack>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--culmen-space-4)" }}>
              <Steps workflow={workflow} />
              <Card.Root
                ref={workflow.attachPanel}
                role="region"
                aria-label="Step settings"
                style={{ flex: "1 1 min(100%, 18rem)", alignSelf: "start" }}
              >
                <ChosenStep workflow={workflow} />
              </Card.Root>
            </div>
          </Stack>
        </AppShell.Main>
        <Said workflow={workflow} />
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
