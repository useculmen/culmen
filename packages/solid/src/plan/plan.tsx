import { createUniqueId, For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { type PlanStep, type PlanStepStatus, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/plan";
import { useLocale } from "../locale/locale.tsx";

type PlanSpecProps = SpecProps<typeof spec>;

export interface PlanProps
  extends
    PlanSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof PlanSpecProps | "title" | "children"> {
  title: string;
  steps: readonly PlanStep[];
  statusLabels?: Partial<Record<PlanStepStatus, string>>;
}

export function Plan(props: PlanProps) {
  const { t } = useLocale();
  const merged = merge({ streaming: false } as const, props);
  const rest = omit(merged, "streaming", "title", "steps", "statusLabels", "class");
  const titleId = createUniqueId();
  return (
    <section
      {...rest}
      class={["culmen-plan", merged.class]}
      data-streaming={merged.streaming ? "" : undefined}
      aria-busy={merged.streaming ? "true" : undefined}
      aria-labelledby={titleId}
    >
      <p class="culmen-plan__title" id={titleId}>
        {merged.title}
      </p>
      <ol class="culmen-plan__steps">
        <For each={merged.steps}>
          {(step) => (
            <li
              class="culmen-plan__step"
              data-status={step.status}
              aria-current={step.status === "active" ? "step" : undefined}
            >
              <span class="culmen-plan__marker" aria-hidden="true" />
              <span class="culmen-plan__label">{step.label}</span>
              <span class="culmen-plan__status">
                {merged.statusLabels?.[step.status] ?? t(`plan.${step.status}`)}
              </span>
            </li>
          )}
        </For>
      </ol>
    </section>
  );
}
