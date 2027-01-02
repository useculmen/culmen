"use client";

import { sankeyMessages } from "@culmen/core";
import {
  sankeyLayout,
  sankeySpot,
  type SankeyFlow,
  type SankeyLayout,
  type SankeyOptions,
} from "@culmen/core/sankey";
import { memo, useMemo } from "react";
import { ChartFrame, usePlot } from "../chart/frame.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useKept } from "../use-kept.ts";
import type { SankeyProps } from "./types.ts";

const drawFlow = ({ path }: SankeyFlow, index: number, active?: "") => (
  <path key={index} className="culmen-sankey__flow" data-active={active} d={path} />
);

interface FlowsProps {
  flows: readonly SankeyFlow[];
  active: number | null;
}

const Flows = memo(function Flows({ flows, active }: FlowsProps) {
  const resting = useMemo(() => flows.map((flow, index) => drawFlow(flow, index)), [flows]);
  const flow = active === null ? undefined : flows[active];
  return flow ? resting.with(active!, drawFlow(flow, active!, "")) : resting;
});

const Nodes = memo(function Nodes({ nodes }: Pick<SankeyLayout, "nodes">) {
  return (
    <>
      {nodes.map(({ x, y, width, height }, index) => (
        <rect
          key={index}
          className="culmen-sankey__node"
          x={x}
          y={y}
          width={width}
          height={Math.max(height, 1)}
        />
      ))}
      {nodes.map(({ texts }, index) =>
        texts.map(({ text, x, y, anchor, isValue }, line) => (
          <text
            key={`${index} ${line}`}
            className={isValue ? "culmen-sankey__value" : "culmen-sankey__label"}
            x={x}
            y={y}
            textAnchor={anchor}
          >
            {text}
          </text>
        )),
      )}
    </>
  );
});

export function Sankey({
  "aria-label": label,
  data,
  source,
  target,
  value,
  sourceLabel = source,
  targetLabel,
  valueLabel,
  format,
  savable = false,
  fileName,
  dataLabel,
  className,
  ...rest
}: SankeyProps) {
  const { locale, t } = useMessages(sankeyMessages);
  const plot = usePlot();
  const options = useKept<SankeyOptions>({
    data,
    source,
    target,
    value,
    targetLabel,
    valueLabel,
    flowLabel: t("sankey.flow", { source: "{source}", target: "{target}" }),
    totalLabel: t("sankey.total", { name: "{name}" }),
    ...plot.size,
    format,
    locale,
  });
  const layout = useKept(useMemo(() => sankeyLayout(options), [options]));
  const largest = layout.stops
    .toSorted((a, b) => b.values[0]!.value - a.values[0]!.value)
    .slice(0, 3)
    .map((stop) => `${stop.label} ${stop.values[0]!.text}`);

  return (
    <ChartFrame
      attributes={rest}
      aria-label={label}
      className={classes("culmen-sankey", className)}
      kind={undefined}
      stacked={undefined}
      plot={plot.ref}
      width={layout.width}
      height={layout.height}
      summary={
        largest.length > 0
          ? t("sankey.summary", { largest: new Intl.ListFormat(locale).format(largest) })
          : t("sankey.empty")
      }
      stops={layout.stops}
      rows={layout.rows}
      rowLabel={sourceLabel}
      columns={layout.columns}
      legend={[]}
      lines={[]}
      dataLabel={dataLabel}
      savable={savable}
      fileName={fileName}
      locate={(left, top) => sankeySpot(layout, left, top)}
      onPress={undefined}
    >
      {({ active }) => (
        <>
          <Flows flows={layout.flows} active={active} />
          <Nodes nodes={layout.nodes} />
        </>
      )}
    </ChartFrame>
  );
}
