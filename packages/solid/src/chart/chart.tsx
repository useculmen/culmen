import { createEffect, createMemo, createSignal, flush, For, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  chartLayout,
  chartSpot,
  chartSummary,
  isRoundChart,
  isZoomableChart,
  loadChartLayout,
  type ChartLayout,
  type ChartLayoutFor,
  type ChartOptions,
  type ChartRange,
  type ChartRow,
  type ChartSeries,
  type ChartTarget,
} from "@culmen/core/chart";
import { chartMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/chart";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { ChartFrame, createPlot } from "./frame.tsx";

type ChartSpecProps = SpecProps<typeof spec>;

export type ChartKind = NonNullable<ChartSpecProps["kind"]>;

export interface ChartPress {
  index: number;
  row: ChartRow;
  series: string;
}

export interface ChartProps
  extends ChartSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof ChartSpecProps | "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  bubble?: string;
  bubbleLabel?: string;
  total?: string;
  targets?: readonly ChartTarget[];
  onPointPress?: (point: ChartPress, details: ChangeDetails) => void;
  xLabel?: string;
  format?: (value: number) => string;
  zoomable?: boolean;
  range?: ChartRange | null;
  defaultRange?: ChartRange | null;
  onRangeChange?: (range: ChartRange | null, details: ChangeDetails) => void;
  savable?: boolean;
  fileName?: string;
  dataLabel?: string;
  class?: string;
}

const tones = ["up", "down", "total"] as const;

const toneLabels = {
  up: "chart.increase",
  down: "chart.decrease",
  total: "chart.total",
} as const;

const lineSlots = (kind: ChartKind, { series }: ChartLayout) =>
  series.some(({ line }) => line === null) && series.some(({ line }) => line)
    ? series.filter((entry) => (entry.kind ?? kind) === "line").map(({ slot }) => slot)
    : [];

export function Chart(props: ChartProps) {
  const { t, locale } = useMessages(chartMessages);
  const rest = omit(
    props,
    "aria-label",
    "data",
    "x",
    "series",
    "bubble",
    "bubbleLabel",
    "total",
    "targets",
    "kind",
    "stacked",
    "onPointPress",
    "xLabel",
    "format",
    "dataLabel",
    "zoomable",
    "range",
    "defaultRange",
    "onRangeChange",
    "savable",
    "fileName",
    "class",
  );
  const plot = createPlot();

  const kind = () => props.kind ?? "bar";
  const round = () => isRoundChart(kind());
  const [loaded, setLoaded] = createSignal<{ kind: ChartKind; layoutFor: ChartLayoutFor }>();
  const layoutFor = () => {
    const given = loaded();
    return given?.kind === kind() ? given.layoutFor : chartLayout;
  };
  const options = createMemo((): ChartOptions => ({
    kind: kind(),
    data: props.data,
    x: props.x,
    series: props.series,
    bubble: props.bubble,
    bubbleLabel: props.bubbleLabel,
    total: props.total,
    totalLabel: t("chart.runningTotal"),
    targets: props.targets ?? [],
    stacked: props.stacked ?? false,
    width: plot.size().width,
    height: plot.size().height,
    locale: locale(),
    ...(props.xLabel ? { xLabel: props.xLabel } : {}),
    ...(props.format ? { format: props.format } : {}),
  }));
  const everything = createMemo(() => layoutFor()(options()));

  const [ownRange, setOwnRange] = createSignal(untrack(() => props.defaultRange ?? null));
  const range = () => {
    if (!isZoomableChart(kind())) return null;
    return props.range === undefined ? ownRange() : props.range;
  };
  const zooms = createMemo(() => isZoomableChart(kind()) && (!!props.zoomable || range() !== null));
  const [zoom, setZoom] = createSignal<typeof import("./zoom-controls.tsx") | "failed">();
  createEffect(zooms, (wanted) => {
    if (wanted)
      import("./zoom-controls.tsx").then(
        (part) => setZoom(() => part),
        () => setZoom("failed"),
      );
  });
  const zoomPart = () => {
    const part = zoom();
    return zooms() && part !== "failed" ? part : undefined;
  };
  const layout = createMemo(
    () => zoomPart()?.zoomLayout(layoutFor(), options(), everything(), range()) ?? everything(),
  );
  const isWaiting = () => range() !== null && zoom() === undefined;
  const changeRange = (next: ChartRange | null, details: ChangeDetails) => {
    props.onRangeChange?.(next, details);
    if (!details.canceled) setOwnRange(next);
    flush();
  };

  createEffect(
    () => {
      const wanted = kind();
      return loaded()?.kind === wanted ? undefined : { wanted, waiting: layout() };
    },
    (pending) => {
      if (!pending) return;
      const { wanted } = pending;
      let isWanted = true;
      void loadChartLayout(wanted)?.then(
        (found) => {
          if (isWanted) setLoaded({ kind: wanted, layoutFor: found });
        },
        () => {},
      );
      return () => (isWanted = false);
    },
  );
  const stop = (index: number | null) => (index === null ? undefined : layout().categories[index]);
  const summary = () =>
    chartSummary(
      kind(),
      props.series,
      layout().categories.map((category) => category.label),
      layout().targets,
      t,
      locale(),
    );
  const lines = createMemo(() => lineSlots(kind(), layout()));
  const legend = () => {
    if (round()) return layout().slices;
    if (kind() === "waterfall")
      return tones
        .filter((tone) => tone !== "total" || props.total !== undefined)
        .map((tone) => ({ label: t(toneLabels[tone]), slot: 1, tone }));
    if (props.series.length < 2 && kind() !== "scatter") return [];
    const hasEndAxis = layout().endTicks.length > 0;
    return props.series.map(({ label, axis }, index) => ({
      label: hasEndAxis && axis === "end" ? t("chart.endAxis", { label }) : label,
      slot: index + 1,
    }));
  };

  const press = (index: number, series: string, event: Event) => {
    const row = props.data[index];
    if (row) props.onPointPress?.({ index, row, series }, changeFrom("point-press", event));
  };

  return (
    <ChartFrame
      attributes={rest}
      aria-label={props["aria-label"]}
      class={props.class}
      kind={kind()}
      stacked={props.stacked}
      plot={plot}
      width={isWaiting() ? 0 : layout().width}
      height={layout().height}
      summary={summary()}
      stops={layout().categories}
      rows={layout().rows}
      rowLabel={props.xLabel ?? props.x}
      columns={layout().columns}
      legend={legend()}
      lines={lines()}
      dataLabel={props.dataLabel}
      savable={props.savable}
      fileName={props.fileName}
      tools={
        zooms()
          ? (desk) => (
              <Show when={zoomPart()} keyed>
                {({ ZoomControls }) => (
                  <ZoomControls
                    plot={plot.element()}
                    desk={desk}
                    zoomable={props.zoomable ?? false}
                    options={options()}
                    layout={layout()}
                    range={range()}
                    count={everything().categories.length}
                    onRangeChange={changeRange}
                  />
                )}
              </Show>
            )
          : undefined
      }
      locate={(x, y) => chartSpot(layout(), x, y)}
      onPress={props.onPointPress && press}
    >
      {({ active, isAimed, isMarked, activate, press: pressMark }) => (
        <>
          <g class="culmen-chart__grid">
            <For each={layout().rings} keyed={false}>
              {(ring) => <path d={ring()} />}
            </For>
            <For each={layout().spokes} keyed={false}>
              {(spoke) => (
                <line x1={layout().center.x} y1={layout().center.y} x2={spoke().x} y2={spoke().y} />
              )}
            </For>
            <For each={layout().yTicks} keyed={false}>
              {(tick) => (
                <line
                  x1={layout().plot.left}
                  x2={layout().plot.right}
                  y1={tick().position}
                  y2={tick().position}
                />
              )}
            </For>
          </g>
          <g class="culmen-chart__axis" data-axis="y">
            <For each={layout().yTicks} keyed={false}>
              {(tick) => (
                <text x={layout().plot.left - 8} y={tick().position}>
                  {tick().label}
                </text>
              )}
            </For>
          </g>
          <Show when={layout().endTicks.length > 0}>
            <g class="culmen-chart__axis" data-axis="end">
              <For each={layout().endTicks} keyed={false}>
                {(tick) => (
                  <text x={layout().plot.right + 8} y={tick().position}>
                    {tick().label}
                  </text>
                )}
              </For>
            </g>
          </Show>
          <g class="culmen-chart__axis" data-axis="x">
            <For each={layout().xTicks} keyed={false}>
              {(tick) => (
                <text x={tick().position} y={layout().plot.bottom + 20}>
                  {tick().label}
                </text>
              )}
            </For>
          </g>
          <Show when={layout().xTitle}>
            {(title) => (
              <g class="culmen-chart__axis" data-axis="x">
                <text x={layout().center.x} y={layout().height - 8}>
                  {title()}
                </text>
              </g>
            )}
          </Show>
          <Show when={layout().spokes.length > 0}>
            <g class="culmen-chart__axis" data-axis="angle">
              <For each={layout().spokes} keyed={false}>
                {(spoke) => (
                  <text x={spoke().labelX} y={spoke().labelY} text-anchor={spoke().anchor}>
                    {spoke().label}
                  </text>
                )}
              </For>
            </g>
          </Show>
          <Show
            when={
              kind() !== "radar" &&
              layout().series.some(({ line }) => line !== null) &&
              stop(active())
            }
          >
            {(category) => (
              <line
                class="culmen-chart__cursor"
                x1={category().x}
                x2={category().x}
                y1={layout().plot.top}
                y2={layout().plot.bottom}
              />
            )}
          </Show>
          <For each={layout().links} keyed={false}>
            {(link) => (
              <line
                class="culmen-chart__link"
                x1={link().x1}
                x2={link().x2}
                y1={link().y}
                y2={link().y}
              />
            )}
          </For>
          <For each={layout().series} keyed={false}>
            {(series) => (
              <g class="culmen-chart__series" data-series={series().slot}>
                <Show when={series().area}>
                  {(path) => <path class="culmen-chart__area" d={path()} />}
                </Show>
                <Show when={lines().includes(series().slot) && series().line}>
                  {(path) => <path class="culmen-chart__casing" d={path()} />}
                </Show>
                <Show when={series().line}>
                  {(path) => <path class="culmen-chart__line" d={path()} />}
                </Show>
                <For each={series().bars} keyed={false}>
                  {(bar, index) => (
                    <path
                      class="culmen-chart__bar"
                      d={bar().path}
                      data-tone={bar().tone}
                      data-active={isMarked(index, series().slot)}
                    />
                  )}
                </For>
                <For each={series().dots} keyed={false}>
                  {(dot) => <circle class="culmen-chart__marker" cx={dot().x} cy={dot().y} r="4" />}
                </For>
                <For each={series().bubbles} keyed={false}>
                  {(bubble) => (
                    <circle
                      class="culmen-chart__bubble"
                      cx={bubble().x}
                      cy={bubble().y}
                      r={bubble().r}
                      data-active={isMarked(bubble().index, series().slot)}
                    />
                  )}
                </For>
                <Show
                  when={series().line !== null && stop(active())?.values[series().slot - 1]?.text}
                >
                  <circle
                    class="culmen-chart__marker"
                    data-active=""
                    cx={series().points[active()!]?.x}
                    cy={series().points[active()!]?.y}
                    r={isAimed(series().slot) ? 6 : 4}
                  />
                </Show>
              </g>
            )}
          </For>
          <For each={layout().targets} keyed={false}>
            {(target) => (
              <g class="culmen-chart__target">
                <line
                  x1={layout().plot.left}
                  x2={layout().plot.right}
                  y1={target().position}
                  y2={target().position}
                />
                <text x={target().labelX} y={target().labelY} text-anchor={target().anchor}>
                  {target().label}
                </text>
              </g>
            )}
          </For>
          <g transform={`translate(${layout().width / 2} ${layout().height / 2})`}>
            <For each={layout().slices} keyed={false}>
              {(slice) => (
                <Show when={slice().track}>
                  {(track) => <path class="culmen-chart__track" d={track()} />}
                </Show>
              )}
            </For>
            <For each={layout().slices} keyed={false}>
              {(slice, index) => (
                <path
                  class="culmen-chart__slice"
                  data-series={slice().slot}
                  d={slice().path}
                  data-active={active() === index ? "" : undefined}
                  onPointerEnter={() => activate(index)}
                  onClick={(event) => pressMark(index, event)}
                />
              )}
            </For>
          </g>
        </>
      )}
    </ChartFrame>
  );
}
