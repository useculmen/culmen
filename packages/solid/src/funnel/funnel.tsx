import { createMemo, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { funnelMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export interface FunnelStep {
  label: string;
  value: number;
}

export interface FunnelProps extends Omit<
  JSX.OlHTMLAttributes<HTMLOListElement>,
  "children" | "aria-label"
> {
  "aria-label": string;
  steps: readonly FunnelStep[];
  format?: Intl.NumberFormatOptions;
}

export function Funnel(props: FunnelProps) {
  const { locale, t } = useMessages(funnelMessages);
  const rest = omit(props, "steps", "format", "class");
  const steps = createMemo(() => {
    const number = new Intl.NumberFormat(locale(), props.format);
    const percent = new Intl.NumberFormat(locale(), {
      style: "percent",
      maximumFractionDigits: 1,
    });
    const amounts = props.steps.map(({ value }) =>
      Number.isFinite(value) ? Math.max(value, 0) : undefined,
    );
    const first = amounts[0] ?? 0;
    return props.steps.map(({ label, value }, index) => {
      const amount = amounts[index];
      const before = amounts[index - 1];
      return {
        label,
        text: Number.isFinite(value) ? number.format(value) : t("funnel.unknown"),
        share: amount ? Math.min(amount / first, 1) * 100 : 0,
        rate:
          amount !== undefined && before
            ? t("funnel.continued", { percent: percent.format(amount / before) })
            : undefined,
      };
    });
  });
  return (
    <ol {...rest} class={["culmen-funnel", props.class]} role="list">
      <For each={steps()} keyed={false}>
        {(step) => (
          <li class="culmen-funnel__step">
            <span class="culmen-funnel__label">{step().label}</span>
            <span class="culmen-funnel__value">{step().text}</span>
            <div class="culmen-funnel__track" aria-hidden="true">
              <div
                class="culmen-funnel__bar"
                style={{ "--culmen-funnel-share": `${step().share}%` }}
              />
            </div>
            <Show when={step().rate}>
              {(rate) => <span class="culmen-funnel__rate">{rate()}</span>}
            </Show>
          </li>
        )}
      </For>
    </ol>
  );
}
