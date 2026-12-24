import type { DataSpec } from "../../contract.ts";

export interface FlowStepNext {
  to: string;
  label?: string;
}

export interface FlowStep {
  id: string;
  title: string;
  stage?: string;
  description?: string;
  image?: string;
  alt?: string;
  next?: readonly FlowStepNext[];
}

export interface StepLink extends FlowStepNext {
  id: string;
  from: string;
  index: number;
  count: number;
}

export const flowStepFields = {
  id: { type: "string", required: true, holds: "A name for the step that no other has" },
  title: { type: "string", required: true, holds: "What the person does there, in a few words" },
  stage: { type: "string", holds: "The part of the flow it belongs to, such as Billing" },
  description: { type: "string", holds: "A sentence or two about the step" },
  image: { type: "url", loads: "image", holds: "The address of a picture of the screen" },
  alt: { type: "string", holds: "What the picture shows" },
  next: {
    type: "list",
    of: {
      to: { type: "string", required: true, holds: "The id of the step it leads to" },
      label: { type: "string", holds: "What takes the person there, such as Card declined" },
    },
    holds:
      "The steps it leads to. The step below it when left out, and an empty list ends the flow",
  },
} as const satisfies Record<string, DataSpec>;

export const stepLinks = (steps: readonly FlowStep[]): StepLink[] => {
  const known = new Set(steps.map(({ id }) => id));
  return steps.flatMap((step, position) => {
    const below = steps[position + 1];
    const next = (step.next ?? (below ? [{ to: below.id }] : [])).filter(({ to }) => known.has(to));
    return next.map((link, index) => ({
      ...link,
      id: `${step.id}/${index}`,
      from: step.id,
      index,
      count: next.length,
    }));
  });
};

export const stagesOf = (steps: readonly FlowStep[]): string[] => [
  ...new Set(steps.flatMap(({ stage }) => (stage ? [stage] : []))),
];

export const uniqueSteps = <T extends FlowStep>(steps: readonly T[]): T[] => {
  const seen = new Set<string>();
  return steps.filter(({ id }) => !seen.has(id) && seen.add(id));
};

export interface StageCard extends FlowStep {
  steps: readonly FlowStep[];
}

export const stageCards = (steps: readonly FlowStep[]): StageCard[] => {
  const cardOf = ({ stage, id }: FlowStep) => JSON.stringify(stage ? { stage } : { step: id });
  const cards = new Map(steps.map((step) => [step.id, cardOf(step)]));
  const links = Map.groupBy(stepLinks(steps), ({ from }) => cards.get(from)!);
  return [...Map.groupBy(steps, cardOf)].map(([id, inside]) => ({
    id,
    title: inside[0]!.stage || inside[0]!.title,
    steps: inside,
    next: [...new Set((links.get(id) ?? []).map(({ to }) => cards.get(to)!))]
      .filter((to) => to !== id)
      .map((to) => ({ to })),
  }));
};

const wordsPerSecond = 3;

export const readingTime = ({ title, description = "" }: FlowStep): number => {
  const words = `${title} ${description}`.trim().split(/\s+/).length;
  return Math.min(12_000, Math.max(3_000, 1_500 + (words / wordsPerSecond) * 1_000));
};
