import { createMemo, omit } from "solid-js";
import { budgetState, usageBudgetMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { Meter, type MeterRootProps } from "../meter/meter.tsx";

export interface UsageBudgetProps extends Omit<
  MeterRootProps,
  "children" | "value" | "min" | "max" | "format" | "getValueLabel" | "locale" | "tone"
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
    const amount = new Intl.NumberFormat(locale(), props.format);
    const amounts = t("usageBudget.used", {
      used: amount.format(props.used),
      limit: amount.format(props.limit),
    });
    const remaining = t(left < 0 ? "usageBudget.over" : "usageBudget.left", {
      amount: amount.format(Math.abs(left)),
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
      value={props.used}
      max={props.limit}
      tone={state().tone}
      getValueLabel={() => text().reading}
    >
      <Meter.Label>{props.label}</Meter.Label>
      <Meter.Value>{text().amounts}</Meter.Value>
      <Meter.Track>
        <Meter.Indicator />
      </Meter.Track>
      <span class="culmen-usage-budget__rest" aria-hidden="true">
        {text().remaining}
      </span>
    </Meter.Root>
  );
}
