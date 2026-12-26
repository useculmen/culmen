"use client";

import { heatmapLayout, heatmapLevels, type HeatmapLayout } from "@culmen/core/heatmap";
import { memo, useId, useMemo } from "react";
import { useKept } from "../use-kept.ts";
import { classes } from "../classes.ts";
import { useLocale } from "../locale/use-locale.ts";
import type { HeatmapProps } from "./types.ts";

interface RowProps {
  row: HeatmapLayout["rows"][number];
  number: Intl.NumberFormat;
}

const Row = memo(function Row({ row, number }: RowProps) {
  return (
    <tr>
      <th className="culmen-heatmap__row" scope="row">
        <span className="culmen-heatmap__label">{row.label}</span>
      </th>
      {row.cells.map((cell, index) => (
        <td key={index} className="culmen-heatmap__cell" data-level={cell?.level}>
          {cell && number.format(cell.value)}
        </td>
      ))}
    </tr>
  );
});

export function Heatmap({
  caption,
  data,
  x,
  y,
  value,
  xLabel,
  yLabel,
  format,
  min,
  max,
  className,
  ...rest
}: HeatmapProps) {
  const { locale } = useLocale();
  const captionId = useId();
  const options = useKept({ data, x, y, value, min, max });
  const { columns, rows, low, high, twoSided } = useKept(
    useMemo(() => heatmapLayout(options), [options]),
  );
  const keptFormat = useKept(format);
  const number = useMemo(() => new Intl.NumberFormat(locale, keptFormat), [locale, keptFormat]);
  return (
    <div
      {...rest}
      className={classes("culmen-heatmap", className)}
      data-scale={twoSided ? "two-sided" : undefined}
    >
      <div
        className="culmen-heatmap__scroll"
        role="region"
        tabIndex={0}
        aria-labelledby={captionId}
      >
        <table className="culmen-heatmap__table">
          <caption className="culmen-heatmap__caption" id={captionId}>
            <span className="culmen-heatmap__title">{caption}</span>
          </caption>
          <thead>
            {xLabel !== undefined && columns.length > 0 && (
              <tr>
                <td className="culmen-heatmap__axis" />
                <th className="culmen-heatmap__axis" scope="colgroup" colSpan={columns.length}>
                  {xLabel}
                </th>
              </tr>
            )}
            <tr>
              {yLabel === undefined ? (
                <td className="culmen-heatmap__axis" />
              ) : (
                <th className="culmen-heatmap__axis" scope="col">
                  {yLabel}
                </th>
              )}
              {columns.map((column, index) => (
                <th key={index} className="culmen-heatmap__column" scope="col">
                  <span className="culmen-heatmap__label">{column}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <Row key={index} row={row} number={number} />
            ))}
          </tbody>
        </table>
      </div>
      {low !== undefined && (
        <div className="culmen-heatmap__legend" aria-hidden="true">
          <span className="culmen-heatmap__end">{number.format(low)}</span>
          {heatmapLevels.map((level) =>
            level === 3 && twoSided ? (
              <span key={level} className="culmen-heatmap__zero" data-level={level}>
                {number.format(0)}
              </span>
            ) : (
              <span key={level} className="culmen-heatmap__step" data-level={level} />
            ),
          )}
          <span className="culmen-heatmap__end">{number.format(high!)}</span>
        </div>
      )}
    </div>
  );
}
