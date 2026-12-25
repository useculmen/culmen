"use client";

import { chartMessages } from "@culmen/core";
import {
  chartLayout,
  chartSummary,
  isRoundChart,
  nearestCategory,
  nearestValue,
  usesTwoAxes,
  type ChartBar,
  type ChartLayout,
  type ChartOptions,
  type ChartPoint,
} from "@culmen/core/chart";
import { changeFrom } from "@culmen/core/controls";
import { memo, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useKept } from "../use-kept.ts";
import { ChartFrame, usePlot, type ChartMarks, type ChartReport } from "./frame.tsx";
import type { ChartKind, ChartProps } from "./types.ts";

const lineSlots = (kind: ChartKind, { series }: ChartLayout) =>
  series.some(({ line }) => line === null) && series.some(({ line }) => line)
    ? series.filter((entry) => (entry.kind ?? kind) === "line").map(({ slot }) => slot)
    : [];

const Backdrop = memo(function Backdrop({ layout }: { layout: ChartLayout }) {
  const { plot, center, spokes, yTicks, endTicks } = layout;
  return (
    <>
      <g className="culmen-chart__grid">
        {layout.rings.map((ring, index) => (
          <path key={index} d={ring} />
        ))}
        {spokes.map((spoke, index) => (
          <line key={index} x1={center.x} y1={center.y} x2={spoke.x} y2={spoke.y} />
        ))}
        {yTicks.map(({ position }, index) => (
          <line key={index} x1={plot.left} x2={plot.right} y1={position} y2={position} />
        ))}
      </g>
      <g className="culmen-chart__axis" data-axis="y">
        {yTicks.map(({ label, position }, index) => (
          <text key={index} x={plot.left - 8} y={position}>
            {label}
          </text>
        ))}
      </g>
      {endTicks.length > 0 && (
        <g className="culmen-chart__axis" data-axis="end">
          {endTicks.map(({ label, position }, index) => (
            <text key={index} x={plot.right + 8} y={position}>
              {label}
            </text>
          ))}
        </g>
      )}
      <g className="culmen-chart__axis" data-axis="x">
        {layout.xTicks.map(({ label, position }, index) => (
          <text key={index} x={position} y={layout.height - 8}>
            {label}
          </text>
        ))}
      </g>
      {spokes.length > 0 && (
        <g className="culmen-chart__axis" data-axis="angle">
          {spokes.map(({ label, labelX, labelY, anchor }, index) => (
            <text key={index} x={labelX} y={labelY} textAnchor={anchor}>
              {label}
            </text>
          ))}
        </g>
      )}
    </>
  );
});

interface TraceProps {
  area: string | null;
  line: string | null;
  dots: readonly ChartPoint[];
  isCased: boolean;
}

const Trace = memo(function Trace({ area, line, dots, isCased }: TraceProps) {
  return (
    <>
      {area && <path className="culmen-chart__area" d={area} />}
      {line && isCased && <path className="culmen-chart__casing" d={line} />}
      {line && <path className="culmen-chart__line" d={line} />}
      {dots.map(({ x, y }, index) => (
        <circle key={index} className="culmen-chart__marker" cx={x} cy={y} r="4" />
      ))}
    </>
  );
});

const drawBar = ({ path }: ChartBar, index: number, active?: "") => (
  <path key={index} className="culmen-chart__bar" d={path} data-active={active} />
);

const Bars = memo(function Bars({
  bars,
  active,
}: {
  bars: readonly ChartBar[];
  active: number | null;
}) {
  const resting = useMemo(() => bars.map((bar, index) => drawBar(bar, index)), [bars]);
  const bar = active === null ? undefined : bars[active];
  return bar ? resting.with(active!, drawBar(bar, active!, "")) : resting;
});

const Targets = memo(function Targets({ targets, plot }: Pick<ChartLayout, "targets" | "plot">) {
  return targets.map(({ label, position, labelX, labelY, anchor }, index) => (
    <g key={index} className="culmen-chart__target">
      <line x1={plot.left} x2={plot.right} y1={position} y2={position} />
      <text x={labelX} y={labelY} textAnchor={anchor}>
        {label}
      </text>
    </g>
  ));
});

const drawMarks = (
  kind: ChartKind,
  layout: ChartLayout,
  lines: readonly number[],
  isPressable: boolean,
  { active, isAimed, activate, press }: ChartMarks,
) => {
  const { width, height, series, slices } = layout;
  const stop = active === null ? undefined : layout.categories[active];
  return (
    <>
      <Backdrop layout={layout} />
      {stop && kind !== "radar" && series.some(({ line }) => line !== null) && (
        <line
          className="culmen-chart__cursor"
          x1={stop.x}
          x2={stop.x}
          y1={layout.plot.top}
          y2={layout.plot.bottom}
        />
      )}
      {series.map(({ slot, area, line, dots, bars, points }, index) => (
        <g key={index} className="culmen-chart__series" data-series={slot}>
          <Trace area={area} line={line} dots={dots} isCased={lines.includes(slot)} />
          <Bars bars={bars} active={!isPressable || isAimed(slot) ? active : null} />
          {line !== null && stop?.values[slot - 1]?.text && (
            <circle
              className="culmen-chart__marker"
              cx={points[active!]?.x}
              cy={points[active!]?.y}
              r={isAimed(slot) ? 6 : 4}
            />
          )}
        </g>
      ))}
      <Targets targets={layout.targets} plot={layout.plot} />
      <g transform={`translate(${width / 2} ${height / 2})`}>
        {slices.map(
          ({ track }, index) =>
            track && <path key={index} className="culmen-chart__track" d={track} />,
        )}
        {slices.map(({ slot, path }, index) => (
          <path
            key={index}
            className="culmen-chart__slice"
            data-series={slot}
            d={path}
            data-active={active === index ? "" : undefined}
            onPointerEnter={() => activate(index)}
            onClick={(event) => press(index, event.nativeEvent)}
          />
        ))}
      </g>
    </>
  );
};

export function Chart({
  "aria-label": label,
  kind = "bar",
  stacked = false,
  data,
  x,
  series,
  targets,
  onPointPress,
  xLabel = x,
  format,
  dataLabel,
  className,
  ref,
}: ChartProps) {
  const { t } = useMessages(chartMessages);
  const latest = useRef({ data, onPointPress });
  const plot = usePlot();
  const options = useKept<ChartOptions>({
    kind,
    data,
    x,
    series,
    targets: targets ?? [],
    stacked,
    ...plot.size,
    ...(format ? { format } : {}),
  });
  const layout = useKept(useMemo(() => chartLayout(options), [options]));
  const lines = useMemo(() => lineSlots(kind, layout), [kind, layout]);
  const columns = useMemo(() => options.series.map((entry) => entry.label), [options]);
  const summary = useMemo(() => {
    const labels = layout.categories.map((category) => category.label);
    return chartSummary(options.kind, options.series, labels, layout.targets);
  }, [options, layout]);

  useLayoutEffect(() => {
    latest.current = { data, onPointPress };
  });

  const press = useCallback<ChartReport>((index, key, event) => {
    const { data: rows, onPointPress: report } = latest.current;
    const row = rows[index];
    if (row) report?.({ index, row, series: key }, changeFrom("point-press", event));
  }, []);

  const round = isRoundChart(kind);
  const names = series.map((entry, index) => ({
    label:
      entry.axis === "end" && kind !== "radar" && usesTwoAxes(series)
        ? t("chart.endAxis", { label: entry.label })
        : entry.label,
    slot: index + 1,
  }));

  const locate = (left: number, top: number) => {
    if (round) return undefined;
    const index = nearestCategory(layout, left, top);
    return { index, at: nearestValue(layout, index, left, top) };
  };

  return (
    <ChartFrame
      aria-label={label}
      className={className}
      ref={ref}
      kind={kind}
      stacked={stacked}
      plot={plot.ref}
      width={layout.width}
      height={layout.height}
      summary={summary}
      stops={layout.categories}
      rows={layout.categories}
      rowLabel={xLabel}
      columns={columns}
      legend={round ? layout.slices : names.length > 1 ? names : []}
      lines={lines}
      dataLabel={dataLabel}
      locate={locate}
      onPress={onPointPress && press}
    >
      {(marks) => drawMarks(kind, layout, lines, onPointPress !== undefined, marks)}
    </ChartFrame>
  );
}
