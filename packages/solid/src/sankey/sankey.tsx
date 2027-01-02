import { createMemo, For, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { sankeyMessages } from "@culmen/core";
import type { ChartRow } from "@culmen/core/chart";
import { sankeyLayout, sankeySpot } from "@culmen/core/sankey";
import { ChartFrame, createPlot } from "../chart/frame.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface SankeyProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  source: string;
  target: string;
  value: string;
  sourceLabel?: string;
  targetLabel?: string;
  valueLabel?: string;
  format?: (value: number) => string;
  savable?: boolean;
  fileName?: string;
  dataLabel?: string;
  class?: string;
}

export function Sankey(props: SankeyProps) {
  const { locale, t } = useMessages(sankeyMessages);
  const rest = omit(
    props,
    "aria-label",
    "data",
    "source",
    "target",
    "value",
    "sourceLabel",
    "targetLabel",
    "valueLabel",
    "format",
    "savable",
    "fileName",
    "dataLabel",
    "class",
  );
  const plot = createPlot();
  const layout = createMemo(() =>
    sankeyLayout({
      data: props.data,
      source: props.source,
      target: props.target,
      value: props.value,
      targetLabel: props.targetLabel,
      valueLabel: props.valueLabel,
      flowLabel: t("sankey.flow", { source: "{source}", target: "{target}" }),
      totalLabel: t("sankey.total", { name: "{name}" }),
      ...plot.size(),
      format: props.format,
      locale: locale(),
    }),
  );
  const summary = () => {
    const largest = layout()
      .stops.toSorted((a, b) => b.values[0]!.value - a.values[0]!.value)
      .slice(0, 3)
      .map(({ label, values }) => `${label} ${values[0]!.text}`);
    return largest.length > 0
      ? t("sankey.summary", { largest: new Intl.ListFormat(locale()).format(largest) })
      : t("sankey.empty");
  };

  return (
    <ChartFrame
      attributes={rest}
      aria-label={props["aria-label"]}
      class={props.class === undefined ? "culmen-sankey" : `culmen-sankey ${props.class}`}
      kind={undefined}
      stacked={undefined}
      plot={plot}
      width={layout().width}
      height={layout().height}
      summary={summary()}
      stops={layout().stops}
      rows={layout().rows}
      rowLabel={props.sourceLabel ?? props.source}
      columns={layout().columns}
      legend={[]}
      lines={[]}
      dataLabel={props.dataLabel}
      savable={props.savable}
      fileName={props.fileName}
      locate={(x, y) => sankeySpot(layout(), x, y)}
      onPress={undefined}
    >
      {({ active }) => (
        <>
          <For each={layout().flows} keyed={false}>
            {(flow, index) => (
              <path
                class="culmen-sankey__flow"
                data-active={active() === index ? "" : undefined}
                d={flow().path}
              />
            )}
          </For>
          <For each={layout().nodes} keyed={false}>
            {(node) => (
              <rect
                class="culmen-sankey__node"
                x={node().x}
                y={node().y}
                width={node().width}
                height={Math.max(node().height, 1)}
              />
            )}
          </For>
          <For each={layout().nodes} keyed={false}>
            {(node) => (
              <For each={node().texts} keyed={false}>
                {(line) => (
                  <text
                    class={line().isValue ? "culmen-sankey__value" : "culmen-sankey__label"}
                    x={line().x}
                    y={line().y}
                    text-anchor={line().anchor}
                  >
                    {line().text}
                  </text>
                )}
              </For>
            )}
          </For>
        </>
      )}
    </ChartFrame>
  );
}
