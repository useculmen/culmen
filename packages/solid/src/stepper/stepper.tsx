import { createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { stepperMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stepper";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

type StepperSpecProps = SpecProps<typeof spec>;

export type StepperOrientation = NonNullable<StepperSpecProps["orientation"]>;

export interface StepperStep {
  label: string;
  description?: string;
  invalid?: boolean;
  reachable?: boolean;
}

export interface StepperProps
  extends
    StepperSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof StepperSpecProps | "children"> {
  steps: readonly StepperStep[];
  current: number;
  onCurrentChange?: (current: number, details: ChangeDetails) => void;
  completedLabel?: string;
}

export function Stepper(props: StepperProps) {
  const { t } = useMessages(stepperMessages);
  const merged = merge({ orientation: "horizontal" } as const, props);
  const rest = omit(
    merged,
    "orientation",
    "steps",
    "current",
    "onCurrentChange",
    "completedLabel",
    "class",
  );
  const id = createUniqueId();
  const about = (index: number, part: string) => `${id}-${index}-${part}`;
  const state = (index: number) =>
    index < merged.current ? "complete" : index === merged.current ? "current" : "upcoming";
  const isMarked = (step: StepperStep, index: number) =>
    step.invalid || state(index) === "complete";
  const describedBy = (step: StepperStep, index: number) =>
    [
      isMarked(step, index) && about(index, "state"),
      step.description && about(index, "description"),
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const canGo = (step: StepperStep, index: number) =>
    merged.onCurrentChange !== undefined &&
    (index === merged.current || (step.reachable ?? index < merged.current));
  return (
    <nav
      aria-label={t("stepper.label")}
      {...rest}
      class={["culmen-stepper", merged.class]}
      data-orientation={merged.orientation}
    >
      <ol class="culmen-stepper__list">
        <For each={merged.steps} keyed={false}>
          {(step, index) => (
            <li
              class="culmen-stepper__step"
              data-state={state(index)}
              data-invalid={step().invalid ? "" : undefined}
              aria-current={state(index) === "current" ? "step" : undefined}
            >
              <span class="culmen-stepper__marker" aria-hidden="true" />
              <Show
                when={canGo(step(), index)}
                fallback={<span class="culmen-stepper__label">{step().label}</span>}
              >
                <button
                  class="culmen-stepper__label"
                  type="button"
                  aria-describedby={describedBy(step(), index)}
                  aria-disabled={index === merged.current ? "true" : undefined}
                  onClick={(event) => {
                    if (index !== merged.current)
                      merged.onCurrentChange?.(index, changeFrom("step-press", event));
                  }}
                >
                  {step().label}
                </button>
              </Show>
              <Show when={isMarked(step(), index)}>
                <span
                  class="culmen-stepper__state"
                  id={canGo(step(), index) ? about(index, "state") : undefined}
                >
                  {step().invalid
                    ? t("stepper.invalid")
                    : (merged.completedLabel ?? t("stepper.completed"))}
                </span>
              </Show>
              <Show when={step().description}>
                <span
                  class="culmen-stepper__description"
                  id={canGo(step(), index) ? about(index, "description") : undefined}
                >
                  {step().description}
                </span>
              </Show>
            </li>
          )}
        </For>
      </ol>
    </nav>
  );
}
