import { createMemo, omit, Show } from "solid-js";
import { budgetState, usageBudgetMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { Meter, type MeterRootProps } from "../meter/meter.tsx";

export interface UsageBudgetProps extends Omit<
  MeterRootProps,
  "children" | "value" | "min" | "max" | "format" | "getValueLabel" | "locale" | "tone" | "shape"
> {
  label: string;
  used: number;
  limit: number;
  warnAt?: number;
  format?: Intl.NumberFormatOptions;
}

export function UsageBudget(props: UsageBudgetProps) {
  const { locale, t } = useMessages(usageBudgetMessages);
  const rest = omit(props, "label", "used", "limit", "warnAt", "format", "class");
  const state = createMemo(() => budgetState(props));
  const text = createMemo(() => {
    const { left } = state();
    const format = new Intl.NumberFormat(locale(), props.format);
    const amount = (value: number) =>
      Number.isNaN(value) ? t("usageBudget.unknown") : format.format(value);
    const amounts = t("usageBudget.used", {
      used: amount(props.used),
      limit: amount(props.limit),
    });
    if (Number.isNaN(left)) return { amounts, reading: amounts };
    const remaining = t(left < 0 ? "usageBudget.over" : "usageBudget.left", {
      amount: amount(Math.abs(left)),
    });
    return {
      amounts,
      remaining,
      reading: t("usageBudget.reading", { amounts, rest: remaining }),
    };
  });
  return (
    <Meter.Root
      {...rest}
      class={
        props.class === undefined ? "culmen-usage-budget" : `culmen-usage-budget ${props.class}`
      }
      value={Number.isNaN(state().left) ? 0 : props.used}
      max={Number.isNaN(props.limit) ? Infinity : props.limit}
      tone={state().tone}
      getValueLabel={() => text().reading}
    >
      <Meter.Label>{props.label}</Meter.Label>
      <Meter.Value>{text().amounts}</Meter.Value>
      <Meter.Track>
        <Meter.Indicator />
      </Meter.Track>
      <Show when={text().remaining}>
        <span class="culmen-usage-budget__rest" aria-hidden="true">
          {text().remaining}
        </span>
      </Show>
    </Meter.Root>
  );
}
