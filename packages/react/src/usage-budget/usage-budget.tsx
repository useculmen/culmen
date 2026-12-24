"use client";

import { budgetState, usageBudgetMessages } from "@culmen/core";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { Meter } from "../meter/index.ts";
import type { UsageBudgetProps } from "./types.ts";

export function UsageBudget({
  label,
  used,
  limit,
  warnAt,
  format,
  className,
  ...rest
}: UsageBudgetProps) {
  const { locale, t } = useMessages(usageBudgetMessages);
  const { left, tone } = budgetState({ used, limit, ...(warnAt !== undefined && { warnAt }) });
  const formatter = new Intl.NumberFormat(locale, format);
  const amount = (value: number) =>
    Number.isNaN(value) ? t("usageBudget.unknown") : formatter.format(value);
  const amounts = t("usageBudget.used", { used: amount(used), limit: amount(limit) });
  const remaining = Number.isNaN(left)
    ? undefined
    : t(left < 0 ? "usageBudget.over" : "usageBudget.left", { amount: amount(Math.abs(left)) });
  const reading =
    remaining === undefined ? amounts : t("usageBudget.reading", { amounts, rest: remaining });
  return (
    <Meter.Root
      {...rest}
      className={classes("culmen-usage-budget", className)}
      value={Number.isNaN(left) ? 0 : used}
      max={Number.isNaN(limit) ? Infinity : limit}
      tone={tone}
      getValueLabel={() => reading}
    >
      <Meter.Label>{label}</Meter.Label>
      <Meter.Value>{amounts}</Meter.Value>
      <Meter.Track>
        <Meter.Indicator />
      </Meter.Track>
      {remaining !== undefined && (
        <span className="culmen-usage-budget__rest" aria-hidden="true">
          {remaining}
        </span>
      )}
    </Meter.Root>
  );
}
