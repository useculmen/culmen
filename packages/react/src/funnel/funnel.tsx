"use client";

import { funnelMessages } from "@culmen/core";
import type { CSSProperties } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { FunnelProps } from "./types.ts";

export function Funnel({ steps, format, className, ...rest }: FunnelProps) {
  const { locale, t } = useMessages(funnelMessages);
  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const amounts = steps.map(({ value }) =>
    Number.isFinite(value) ? Math.max(value, 0) : undefined,
  );
  const first = amounts[0] ?? 0;
  return (
    <ol {...rest} className={classes("culmen-funnel", className)} role="list">
      {steps.map(({ label, value }, index) => {
        const amount = amounts[index];
        const before = amounts[index - 1];
        const share = amount ? Math.min(amount / first, 1) * 100 : 0;
        return (
          <li key={index} className="culmen-funnel__step">
            <span className="culmen-funnel__label">{label}</span>
            <span className="culmen-funnel__value">
              {Number.isFinite(value) ? number.format(value) : t("funnel.unknown")}
            </span>
            <div className="culmen-funnel__track" aria-hidden="true">
              <div
                className="culmen-funnel__bar"
                style={{ "--culmen-funnel-share": `${share}%` } as CSSProperties}
              />
            </div>
            {amount !== undefined && !!before && (
              <span className="culmen-funnel__rate">
                {t("funnel.continued", { percent: percent.format(amount / before) })}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
