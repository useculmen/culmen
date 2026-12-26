"use client";

import { treemapMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  treemapLayout,
  treemapSpot,
  type TreemapCell,
  type TreemapOptions,
} from "@culmen/core/treemap";
import { memo, useMemo } from "react";
import { ChartFrame, usePlot, type ChartReport } from "../chart/frame.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useKept, useKeptCallback } from "../use-kept.ts";
import type { TreemapProps } from "./types.ts";

const drawCell = ({ slot, tile }: TreemapCell, index: number, active?: "") => (
  <rect
    key={index}
    className="culmen-treemap__cell"
    data-series={slot}
    data-active={active}
    x={tile.x}
    y={tile.y}
    width={tile.width}
    height={tile.height}
    rx="2"
  />
);

interface CellsProps {
  cells: readonly TreemapCell[];
  active: number | null;
}

const Cells = memo(function Cells({ cells, active }: CellsProps) {
  const resting = useMemo(() => cells.map((cell, index) => drawCell(cell, index)), [cells]);
  const cell = active === null ? undefined : cells[active];
  return cell ? resting.with(active!, drawCell(cell, active!, "")) : resting;
});

const Texts = memo(function Texts({ cells }: Pick<CellsProps, "cells">) {
  return cells.map(({ texts }, index) =>
    texts.map(({ text, x, y, isValue }, line) => (
      <text
        key={`${index} ${line}`}
        className={isValue ? "culmen-treemap__value" : "culmen-treemap__label"}
        x={x}
        y={y}
      >
        {text}
      </text>
    )),
  );
});

export function Treemap({
  "aria-label": label,
  data,
  x,
  value,
  group,
  xLabel = x,
  valueLabel,
  groupLabel,
  format,
  onCellPress,
  savable = false,
  fileName,
  dataLabel,
  className,
  ...rest
}: TreemapProps) {
  const { locale, t } = useMessages(treemapMessages);
  const plot = usePlot();
  const options = useKept<TreemapOptions>({
    data,
    x,
    value,
    valueLabel,
    group,
    groupLabel,
    shareLabel: t("treemap.share"),
    locale,
    ...plot.size,
    format,
  });
  const layout = useKept(useMemo(() => treemapLayout(options), [options]));
  const { cells } = layout;
  const largest = cells
    .toSorted((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((cell) => `${cell.label} ${cell.share}`);
  const press = useKeptCallback<ChartReport>((index, _, event) => {
    const row = data[index];
    if (row) onCellPress?.({ index, row }, changeFrom("cell-press", event));
  });

  return (
    <ChartFrame
      attributes={rest}
      aria-label={label}
      className={classes("culmen-treemap", className)}
      kind={undefined}
      stacked={undefined}
      plot={plot.ref}
      width={layout.width}
      height={layout.height}
      summary={
        largest.length > 0
          ? t("treemap.summary", { largest: new Intl.ListFormat(locale).format(largest) })
          : t("treemap.empty")
      }
      stops={layout.stops}
      rows={layout.rows}
      rowLabel={xLabel}
      columns={layout.columns}
      legend={
        group === undefined
          ? []
          : layout.groups.map(({ label: name, slot, text }) => ({ label: `${name} ${text}`, slot }))
      }
      lines={[]}
      dataLabel={dataLabel}
      savable={savable}
      fileName={fileName}
      locate={(left, top) => treemapSpot(layout, left, top)}
      onPress={onCellPress && press}
    >
      {({ active }) => (
        <>
          <Cells cells={cells} active={active} />
          <Texts cells={cells} />
        </>
      )}
    </ChartFrame>
  );
}
