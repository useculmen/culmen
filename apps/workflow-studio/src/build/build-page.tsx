import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/flow-canvas.css";
import "@culmen/css/live-region.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/visually-hidden.css";
import { runIcon } from "@culmen/icons";
import { Badge } from "@culmen/solid/badge";
import { Button } from "@culmen/solid/button";
import { Card } from "@culmen/solid/card";
import { FlowCanvas } from "@culmen/solid/flow-canvas";
import { LiveRegion } from "@culmen/solid/live-region";
import { NativeSelect } from "@culmen/solid/native-select";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { createMemo, createSignal, Show, useContext } from "solid-js";
import { stepLooks } from "../runs/looks.ts";
import { triggersFor, unlinkedSteps } from "../studio/run.ts";
import { kinds, missingIn, type Step } from "../studio/steps.ts";
import { StudioContext } from "../studio/studio.ts";
import { StepSettings } from "./step-settings.tsx";

const endings = {
  running: "The test run has started.",
  done: "The test run is done.",
  failed: "The test run failed.",
  canceled: "The test run stopped.",
};

const countSteps = (count: number) => `${count} ${count === 1 ? "step is" : "steps are"}`;

export function BuildPage() {
  const studio = useContext(StudioContext);
  const [selected, setSelected] = createSignal<string[]>([]);
  const [showsMissing, setShowsMissing] = createSignal(false);
  const [problem, setProblem] = createSignal("");
  const [ticketId, setTicketId] = createSignal(studio.tickets[0]?.id ?? "");
  let panel!: HTMLElement;

  const chosen = createMemo(() => {
    const [id, ...others] = selected();
    return others.length === 0 ? studio.draft().nodes.find((step) => step.id === id) : undefined;
  });
  const isLive = createMemo(
    () => JSON.stringify(studio.published()) === JSON.stringify(studio.draft()),
  );
  const isTesting = () => studio.test()?.status === "running";
  const resultOf = (step: Step) => studio.test()?.steps.find(({ id }) => id === step.id);

  const ready = () => {
    const { nodes } = studio.draft();
    if (!nodes.some(({ kind }) => kind === "trigger")) {
      setProblem("Add a trigger, so that the workflow can start.");
      return false;
    }
    const unfinished = nodes.filter((step) => missingIn(step).length > 0);
    const [first] = unfinished;
    setShowsMissing(first !== undefined);
    if (!first) {
      const [stray, ...others] = unlinkedSteps(studio.draft());
      if (stray) {
        setSelected([stray.id]);
        setProblem(`${countSteps(others.length + 1)} not linked to a trigger.`);
      } else setProblem("");
      return !stray;
    }
    setProblem(`${countSteps(unfinished.length)} not set up.`);
    setSelected([first.id]);
    requestAnimationFrame(() => panel.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    return false;
  };
  const test = () => {
    const ticket = studio.tickets.find(({ id }) => id === ticketId());
    if (!ticket || !ready()) return;
    if (triggersFor(studio.draft(), ticket).length > 0) studio.startTest(ticket);
    else setProblem("No trigger starts for this ticket. Choose another one.");
  };
  const publish = () => {
    if (ready()) void studio.publish();
  };
  const changeStep = (id: string, change: Partial<Step>) => {
    const { nodes, links } = studio.draft();
    setProblem("");
    studio.change({
      nodes: nodes.map((step) => (step.id === id ? { ...step, ...change } : step)),
      links,
    });
  };

  return (
    <div class="build">
      <Stack direction="row" align="center" gap="2" wrap>
        <Badge class="push" tone={isLive() ? "success" : "warning"}>
          {isLive() ? "Live" : "Changes not live"}
        </Badge>
        <NativeSelect
          size="sm"
          label={<VisuallyHidden>Ticket for the test run</VisuallyHidden>}
          items={studio.tickets.map(({ id, subject, isReopened }) => ({
            value: id,
            label: isReopened ? `${subject} (reopened)` : subject,
          }))}
          value={ticketId()}
          onValueChange={setTicketId}
        />
        <Button
          size="sm"
          variant="outline"
          startIcon={runIcon}
          loading={isTesting()}
          onClick={test}
        >
          Test run
        </Button>
        <Button size="sm" loading={studio.isPublishing()} onClick={publish}>
          Publish
        </Button>
      </Stack>
      <div role="alert">
        <Show when={problem()}>
          <Text size="sm" tone="danger">
            {problem()}
          </Text>
        </Show>
      </div>
      <div class="canvas-and-settings">
        <FlowCanvas
          class="canvas"
          aria-label="Steps of the workflow"
          kinds={kinds}
          flow={studio.draft()}
          onFlowChange={(flow, { change }) => {
            setProblem("");
            studio.change(flow, {
              keepsTest:
                change.links.length === 0 && change.nodes.every(({ type }) => type === "changed"),
            });
          }}
          selection={selected()}
          onSelectionChange={setSelected}
          createNode={(node) => ({ ...node, settings: {} })}
        >
          {(step) => (
            <Show
              when={studio.test()}
              fallback={
                <Show when={missingIn(step).length > 0}>
                  <Badge tone="warning">Not set up</Badge>
                </Show>
              }
            >
              {(run) => {
                const look = () => {
                  const result = resultOf(step);
                  if (result) return stepLooks[result.status];
                  return run().status === "running" ? stepLooks.waiting : stepLooks.skipped;
                };
                return <Badge tone={look().badge}>{look().label}</Badge>;
              }}
            </Show>
          )}
        </FlowCanvas>
        <Card.Root
          ref={(element: HTMLElement) => (panel = element)}
          class="settings"
          role="region"
          aria-label="Step settings"
        >
          <Show
            when={chosen()?.id}
            keyed
            fallback={<Text tone="muted">Choose a step to see its settings.</Text>}
          >
            {(id) => (
              <Show when={chosen()}>
                {(step) => (
                  <Stack gap="4">
                    <Show when={resultOf(step())?.description}>
                      {(description) => (
                        <Stack gap="1" class="result">
                          <Text size="sm" tone="muted">
                            Result of the test run
                          </Text>
                          <Text size="sm">{description()}</Text>
                        </Stack>
                      )}
                    </Show>
                    <StepSettings
                      step={step()}
                      showsMissing={showsMissing()}
                      onChange={(change) => changeStep(id, change)}
                    />
                  </Stack>
                )}
              </Show>
            )}
          </Show>
        </Card.Root>
      </div>
      <LiveRegion>
        {(() => {
          const run = studio.test();
          return run ? endings[run.status] : "";
        })()}
      </LiveRegion>
    </div>
  );
}
