"use client";

import { segmentedBarMessages } from "@culmen/core";
import { chartSlots } from "@culmen/core/chart";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { SegmentedBarProps } from "./types.ts";

export function SegmentedBar({
  size = "md",
  segments,
  max,
  remainderLabel,
  format,
  className,
  ...rest
}: SegmentedBarProps) {
  const { locale, t } = useMessages(segmentedBarMessages);
  if (segments.length > chartSlots)
    throw new RangeError(
      `A segmented bar shows at most ${chartSlots} parts. Group the smallest into Other.`,
    );
  const amounts = segments.map(({ value }) => (Number.isFinite(value) ? Math.max(value, 0) : 0));
  const used = amounts.reduce((sum, amount) => sum + amount, 0);
  const total = Math.max(used, max ?? 0);
  const number = new Intl.NumberFormat(locale, format);
  return (
    <figure {...rest} className={classes("culmen-segmented-bar", className)} data-size={size}>
      <div className="culmen-segmented-bar__track" aria-hidden="true">
        {amounts.map(
          (amount, index) =>
            amount > 0 && (
              <div
                key={index}
                className="culmen-segmented-bar__segment"
                data-series={index + 1}
                style={{ inlineSize: `${(amount / total) * 100}%` }}
              />
            ),
        )}
      </div>
      <ul className="culmen-segmented-bar__legend" role="list">
        {segments.map(({ label, value }, index) => (
          <li key={index} className="culmen-segmented-bar__item" data-series={index + 1}>
            <span className="culmen-segmented-bar__label">{label}</span>
            <span className="culmen-segmented-bar__value">
              {Number.isFinite(value) ? number.format(value) : t("segmentedBar.unknown")}
            </span>
          </li>
        ))}
        {max !== undefined && remainderLabel && (
          <li className="culmen-segmented-bar__item" data-remainder="">
            <span className="culmen-segmented-bar__label">{remainderLabel}</span>
            <span className="culmen-segmented-bar__value">{number.format(total - used)}</span>
          </li>
        )}
      </ul>
    </figure>
  );
}
