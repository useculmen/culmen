import { ticketEvents, type Step, type Workflow } from "./steps.ts";

export interface Ticket {
  id: string;
  from: string;
  subject: string;
  isReopened?: boolean;
}

export interface StepResult {
  description: string;
  output?: string;
}

export type RunStep = (step: Step, run: Run, signal: AbortSignal) => Promise<StepResult>;

export interface StepRun {
  id: string;
  label: string;
  status: "running" | "done" | "failed" | "canceled";
  description?: string;
  at: number;
}

export interface Run {
  id: string;
  ticket: Ticket;
  isTest: boolean;
  status: "running" | "done" | "failed" | "canceled";
  startedAt: number;
  endedAt?: number;
  steps: readonly StepRun[];
}

export const triggersFor = ({ nodes }: Workflow, { isReopened = false }: Ticket) => {
  const event = isReopened ? ticketEvents.reopened : ticketEvents.arrived;
  return nodes.filter(({ kind, settings }) => kind === "trigger" && settings["event"] === event);
};

const stepsAfter = ({ links }: Workflow, id: string) => {
  const found = new Set<string>();
  const waiting = [id];
  while (waiting.length > 0) {
    const from = waiting.pop();
    for (const link of links) {
      if (link.from !== from || found.has(link.to)) continue;
      found.add(link.to);
      waiting.push(link.to);
    }
  }
  return found;
};

export const unlinkedSteps = (workflow: Workflow) => {
  const triggers = workflow.nodes.filter(({ kind }) => kind === "trigger");
  const linked = new Set(triggers.flatMap(({ id }) => [id, ...stepsAfter(workflow, id)]));
  return workflow.nodes.filter(({ id }) => !linked.has(id));
};

export const nextSteps = ({ nodes, links }: Workflow, step: Step, output = "out") => {
  const ids = links
    .filter((link) => link.from === step.id && link.output === output)
    .map(({ to }) => to);
  return nodes.filter(({ id }) => ids.includes(id));
};

export const startRun = (
  ticket: Ticket,
  {
    id = crypto.randomUUID(),
    isTest = false,
    now = Date.now,
  }: { id?: string; isTest?: boolean; now?: () => number } = {},
): Run => ({ id, ticket, isTest, status: "running", startedAt: now(), steps: [] });

export const finishRun = async (
  workflow: Workflow,
  first: Run,
  {
    runStep,
    signal,
    onChange,
    now = Date.now,
  }: {
    runStep: RunStep;
    signal: AbortSignal;
    onChange: (run: Run) => void;
    now?: () => number;
  },
) => {
  let run = first;
  const change = (made: Partial<Run>) => {
    run = { ...run, ...made };
    onChange(run);
  };
  const setStep = (id: string, made: Partial<StepRun>) =>
    run.steps.map((step) => (step.id === id ? { ...step, ...made } : step));

  let waiting = triggersFor(workflow, run.ticket);
  const seen = new Set(waiting.map(({ id }) => id));
  while (waiting.length > 0) {
    const later = new Set(waiting.flatMap(({ id }) => [...stepsAfter(workflow, id)]));
    const step = waiting.find(({ id }) => !later.has(id)) ?? waiting[0]!;
    waiting = waiting.filter((other) => other !== step);
    const { id, label } = step;
    change({ steps: [...run.steps, { id, label, status: "running", at: now() }] });
    try {
      const { description, output } = await runStep(step, run, signal);
      signal.throwIfAborted();
      change({ steps: setStep(id, { status: "done", description }) });
      for (const next of nextSteps(workflow, step, output)) {
        if (seen.has(next.id)) continue;
        seen.add(next.id);
        waiting.push(next);
      }
    } catch (error) {
      const status = signal.aborted ? "canceled" : "failed";
      const description =
        error instanceof Error && !signal.aborted ? error.message : "Stopped by you";
      change({ steps: setStep(id, { status, description }), status, endedAt: now() });
      return;
    }
  }
  change({ status: "done", endedAt: now() });
};
