import { createMemo, For, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { treemapMessages, type ChangeDetails } from "@culmen/core";
import type { ChartRow } from "@culmen/core/chart";
import { treemapLayout, treemapSpot } from "@culmen/core/treemap";
import { changeFrom } from "../change.ts";
import { ChartFrame, createPlot } from "../chart/frame.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface TreemapPress {
  index: number;
  row: ChartRow;
}

export interface TreemapProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  value: string;
  group?: string;
  xLabel?: string;
  valueLabel?: string;
  groupLabel?: string;
  format?: (value: number) => string;
  onCellPress?: (cell: TreemapPress, details: ChangeDetails) => void;
  savable?: boolean;
  fileName?: string;
  dataLabel?: string;
  class?: string;
}

export function Treemap(props: TreemapProps) {
  const { locale, t } = useMessages(treemapMessages);
  const rest = omit(
    props,
    "aria-label",
    "data",
    "x",
    "value",
    "group",
    "xLabel",
    "valueLabel",
    "groupLabel",
    "format",
    "onCellPress",
    "savable",
    "fileName",
    "dataLabel",
    "class",
  );
  const plot = createPlot();
  const layout = createMemo(() =>
    treemapLayout({
      data: props.data,
      x: props.x,
      value: props.value,
      valueLabel: props.valueLabel,
      group: props.group,
      groupLabel: props.groupLabel,
      shareLabel: t("treemap.share"),
      locale: locale(),
      ...plot.size(),
      format: props.format,
    }),
  );
  const summary = () => {
    const largest = layout()
      .cells.toSorted((a, b) => b.value - a.value)
      .slice(0, 3)
      .map(({ label, share }) => `${label} ${share}`);
    return largest.length > 0
      ? t("treemap.summary", { largest: new Intl.ListFormat(locale()).format(largest) })
      : t("treemap.empty");
  };
  const press = (index: number, _: string, event: Event) => {
    const row = props.data[index];
    if (row) props.onCellPress?.({ index, row }, changeFrom("cell-press", event));
  };

  return (
    <ChartFrame
      attributes={rest}
      aria-label={props["aria-label"]}
      class={props.class === undefined ? "culmen-treemap" : `culmen-treemap ${props.class}`}
      kind={undefined}
      stacked={undefined}
      plot={plot}
      width={layout().width}
      height={layout().height}
      summary={summary()}
      stops={layout().stops}
      rows={layout().rows}
      rowLabel={props.xLabel ?? props.x}
      columns={layout().columns}
      legend={
        props.group === undefined
          ? []
          : layout().groups.map(({ label, slot, text }) => ({ label: `${label} ${text}`, slot }))
      }
      lines={[]}
      dataLabel={props.dataLabel}
      savable={props.savable}
      fileName={props.fileName}
      locate={(x, y) => treemapSpot(layout(), x, y)}
      onPress={props.onCellPress && press}
    >
      {({ active }) => (
        <>
          <For each={layout().cells} keyed={false}>
            {(cell, index) => (
              <rect
                class="culmen-treemap__cell"
                data-series={cell().slot}
                data-active={active() === index ? "" : undefined}
                x={cell().tile.x}
                y={cell().tile.y}
                width={cell().tile.width}
                height={cell().tile.height}
                rx="2"
              />
            )}
          </For>
          <For each={layout().cells} keyed={false}>
            {(cell) => (
              <For each={cell().texts} keyed={false}>
                {(line) => (
                  <text
                    class={line().isValue ? "culmen-treemap__value" : "culmen-treemap__label"}
                    x={line().x}
                    y={line().y}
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
