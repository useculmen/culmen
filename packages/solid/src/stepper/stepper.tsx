import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { stepperMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stepper";
import { useMessages } from "../locale/locale.tsx";

type StepperSpecProps = SpecProps<typeof spec>;

export type StepperOrientation = NonNullable<StepperSpecProps["orientation"]>;

export interface StepperStep {
  label: string;
}

export interface StepperProps
  extends
    StepperSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof StepperSpecProps | "children"> {
  steps: readonly StepperStep[];
  current: number;
  completedLabel?: string;
}

export function Stepper(props: StepperProps) {
  const { t } = useMessages(stepperMessages);
  const merged = merge({ orientation: "horizontal" } as const, props);
  const rest = omit(merged, "orientation", "steps", "current", "completedLabel", "class");
  const state = (index: number) =>
    index < merged.current ? "complete" : index === merged.current ? "current" : "upcoming";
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
              aria-current={state(index) === "current" ? "step" : undefined}
            >
              <span class="culmen-stepper__marker" aria-hidden="true" />
              <span class="culmen-stepper__label">{step().label}</span>
              <Show when={state(index) === "complete"}>
                <span class="culmen-stepper__state">
                  {merged.completedLabel ?? t("stepper.completed")}
                </span>
              </Show>
            </li>
          )}
        </For>
      </ol>
    </nav>
  );
}
