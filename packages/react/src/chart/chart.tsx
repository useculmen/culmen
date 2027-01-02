"use client";

import { chartMessages, type ChangeDetails } from "@culmen/core";
import {
  chartLayout,
  chartSpot,
  chartSummary,
  isRoundChart,
  isZoomableChart,
  loadChartLayout,
  type ChartBar,
  type ChartBubble,
  type ChartLayout,
  type ChartLayoutFor,
  type ChartOptions,
  type ChartPoint,
  type ChartRange,
} from "@culmen/core/chart";
import { changeFrom } from "@culmen/core/controls";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useKept } from "../use-kept.ts";
import {
  ChartFrame,
  usePlot,
  type ChartDesk,
  type ChartMarks,
  type ChartReport,
} from "./frame.tsx";
import type { ChartKind, ChartProps } from "./types.ts";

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
          <text key={index} x={position} y={plot.bottom + 20}>
            {label}
          </text>
        ))}
      </g>
      {layout.xTitle && (
        <g className="culmen-chart__axis" data-axis="x">
          <text x={center.x} y={layout.height - 8}>
            {layout.xTitle}
          </text>
        </g>
      )}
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

const drawBar = ({ path, tone }: ChartBar, index: number, active?: "") => (
  <path key={index} className="culmen-chart__bar" d={path} data-tone={tone} data-active={active} />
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

const drawBubble = ({ x, y, r }: ChartBubble, at: number, active?: "") => (
  <circle key={at} className="culmen-chart__bubble" cx={x} cy={y} r={r} data-active={active} />
);

const Bubbles = memo(function Bubbles({
  bubbles,
  active,
}: {
  bubbles: readonly ChartBubble[];
  active: number | null;
}) {
  const resting = useMemo(() => bubbles.map((bubble, at) => drawBubble(bubble, at)), [bubbles]);
  const at = bubbles.findIndex(({ index }) => index === active);
  return at < 0 ? resting : resting.with(at, drawBubble(bubbles[at]!, at, ""));
});

const Links = memo(function Links({ links }: Pick<ChartLayout, "links">) {
  return links.map(({ x1, x2, y }, index) => (
    <line key={index} className="culmen-chart__link" x1={x1} x2={x2} y1={y} y2={y} />
  ));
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
      <Links links={layout.links} />
      {series.map(({ slot, area, line, dots, bars, bubbles, points }, index) => (
        <g key={index} className="culmen-chart__series" data-series={slot}>
          <Trace area={area} line={line} dots={dots} isCased={lines.includes(slot)} />
          <Bars bars={bars} active={!isPressable || isAimed(slot) ? active : null} />
          {bubbles.length > 0 && (
            <Bubbles bubbles={bubbles} active={!isPressable || isAimed(slot) ? active : null} />
          )}
          {line !== null && stop?.values[slot - 1]?.text && (
            <circle
              className="culmen-chart__marker"
              data-active=""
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

const useLayoutFor = (options: ChartOptions) => {
  const [loaded, setLoaded] = useState<{ kind: ChartKind; layoutFor: ChartLayoutFor }>();
  const isLoaded = loaded?.kind === options.kind;
  const waiting = isLoaded ? undefined : options;
  useEffect(() => {
    if (!waiting) return;
    const { kind } = waiting;
    let isWanted = true;
    void loadChartLayout(kind)?.then(
      (layoutFor) => {
        if (isWanted) setLoaded({ kind, layoutFor });
      },
      () => {},
    );
    return () => {
      isWanted = false;
    };
  }, [waiting]);
  return isLoaded ? loaded.layoutFor : chartLayout;
};

const loadZoom = () => import("./zoom-controls.tsx");

const useZoom = (isWanted: boolean) => {
  const [zoom, setZoom] = useState<Awaited<ReturnType<typeof loadZoom>> | "failed">();
  useEffect(() => {
    if (isWanted) loadZoom().then(setZoom, () => setZoom("failed"));
  }, [isWanted]);
  return zoom;
};

export function Chart({
  "aria-label": label,
  kind = "bar",
  stacked = false,
  data,
  x,
  series,
  bubble,
  bubbleLabel,
  total,
  targets,
  onPointPress,
  xLabel = x,
  format,
  zoomable = false,
  range,
  defaultRange = null,
  onRangeChange,
  savable = false,
  fileName,
  dataLabel,
  className,
  ...rest
}: ChartProps) {
  const { t, locale } = useMessages(chartMessages);
  const latest = useRef({ data, onPointPress });
  const plot = usePlot();
  const options = useKept<ChartOptions>({
    kind,
    data,
    x,
    xLabel,
    series,
    bubble,
    bubbleLabel,
    total,
    totalLabel: t("chart.runningTotal"),
    targets: targets ?? [],
    stacked,
    ...plot.size,
    locale,
    ...(format ? { format } : {}),
  });
  const layoutFor = useLayoutFor(options);
  const everything = useMemo(() => layoutFor(options), [layoutFor, options]);
  const [ownRange, setOwnRange] = useState(defaultRange);
  const isZoomable = isZoomableChart(kind);
  const part = useKept(isZoomable ? (range === undefined ? ownRange : range) : null);
  const zooms = isZoomable && (zoomable || part !== null);
  const loaded = useZoom(zooms);
  const zoom = zooms && loaded !== "failed" ? loaded : undefined;
  const zoomLayout = zoom?.zoomLayout;
  const layout = useKept(
    useMemo(
      () => zoomLayout?.(layoutFor, options, everything, part) ?? everything,
      [zoomLayout, layoutFor, options, everything, part],
    ),
  );
  const desk = useRef<ChartDesk>(null);
  const changeRange = (next: ChartRange | null, details: ChangeDetails) => {
    onRangeChange?.(next, details);
    if (!details.canceled) setOwnRange(next);
  };
  const lines = useMemo(() => lineSlots(kind, layout), [kind, layout]);
  const summary = useMemo(() => {
    const labels = layout.categories.map((category) => category.label);
    return chartSummary(options.kind, options.series, labels, layout.targets, t, locale);
  }, [options, layout, t, locale]);

  useLayoutEffect(() => {
    latest.current = { data, onPointPress };
  });

  const press = useCallback<ChartReport>((index, key, event) => {
    const { data: rows, onPointPress: report } = latest.current;
    const row = rows[index];
    if (row) report?.({ index, row, series: key }, changeFrom("point-press", event));
  }, []);

  const round = isRoundChart(kind);
  const changes = tones
    .filter((tone) => tone !== "total" || total !== undefined)
    .map((tone) => ({ label: t(toneLabels[tone]), slot: 1, tone }));
  const names = series.map((entry, index) => ({
    label:
      entry.axis === "end" && layout.endTicks.length > 0
        ? t("chart.endAxis", { label: entry.label })
        : entry.label,
    slot: index + 1,
  }));

  const named = names.length > 1 || kind === "scatter" ? names : [];
  const legend = round ? layout.slices : kind === "waterfall" ? changes : named;

  return (
    <ChartFrame
      attributes={rest}
      aria-label={label}
      className={className}
      kind={kind}
      stacked={stacked}
      plot={plot.ref}
      width={part !== null && loaded === undefined ? 0 : layout.width}
      height={layout.height}
      summary={summary}
      stops={layout.categories}
      rows={layout.rows}
      rowLabel={xLabel}
      columns={layout.columns}
      legend={legend}
      lines={lines}
      dataLabel={dataLabel}
      savable={savable}
      fileName={fileName}
      desk={desk}
      tools={
        zooms && (
          <>
            {zoom && (
              <zoom.ZoomControls
                plot={plot.ref}
                desk={desk}
                zoomable={zoomable}
                options={options}
                layout={layout}
                range={part}
                count={everything.categories.length}
                onRangeChange={changeRange}
              />
            )}
          </>
        )
      }
      locate={(left, top) => chartSpot(layout, left, top)}
      onPress={onPointPress && press}
    >
      {(marks) => drawMarks(kind, layout, lines, onPointPress !== undefined, marks)}
    </ChartFrame>
  );
}
