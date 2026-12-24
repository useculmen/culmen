"use client";

import { chartMessages, keepEqual } from "@culmen/core";
import {
  chartLayout,
  chartSummary,
  describeCategory,
  isRoundChart,
  nearestCategory,
  nearestValue,
  usesTwoAxes,
  type ChartBar,
  type ChartCategory,
  type ChartLayout,
  type ChartOptions,
  type ChartPoint,
  type ChartSeries,
} from "@culmen/core/chart";
import { changeFrom } from "@culmen/core/controls";
import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import type { ChartKind, ChartProps } from "./types.ts";

type Press = (index: number, series: string, event: Event) => void;

const moves: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => Math.min(index + 1, last),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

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

interface PlotProps {
  ref: RefObject<HTMLDivElement | null>;
  kind: ChartKind;
  layout: ChartLayout;
  lines: readonly number[];
  summary: string;
  onPress: Press | undefined;
  children: ReactNode;
}

function Plot({ ref, kind, layout, lines, summary, onPress, children }: PlotProps) {
  const [active, setActive] = useState<number | null>(null);
  const [aimed, setAimed] = useState(0);
  const [status, setStatus] = useState("");
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const { width, height, categories, series, slices } = layout;
  const round = isRoundChart(kind);
  const current = active === null ? undefined : categories[active];
  const isAimed = (slot: number) => onPress !== undefined && aimed === slot - 1;

  const activate = (index: number | null) => {
    if (index !== active) setActive(index);
  };

  const aim = (event: MouseEvent<HTMLElement>) => {
    if (round || categories.length === 0) return undefined;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const [x, y] = [event.clientX - left, event.clientY - top];
    const index = nearestCategory(layout, x, y);
    activate(index);
    if (!onPress) return undefined;
    const at = nearestValue(layout, index, x, y);
    if (at !== aimed) setAimed(at);
    return { index, at };
  };

  const press = (index: number, at: number, event: Event) => {
    const value = categories[index]?.values[at];
    if (value?.text) onPress?.(index, value.key, event);
  };

  const click = (event: MouseEvent<HTMLElement>) => {
    if (!onPress) return;
    if (round) {
      const slice = (event.target as Element).closest<SVGElement>(".culmen-chart__slice");
      if (slice) press(Number(slice.dataset["series"]) - 1, 0, event.nativeEvent);
      return;
    }
    const point = aim(event);
    if (point) press(point.index, point.at, event.nativeEvent);
  };

  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") return activate(null);
    const last = categories.length - 1;
    if (last < 0) return;
    if (onPress && active !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return press(active, round ? 0 : aimed, event.nativeEvent);
    }
    const isAcross = onPress && (event.key === "ArrowUp" || event.key === "ArrowDown");
    const move = moves[event.key];
    if (!move && !isAcross) return;
    event.preventDefault();
    const next = Math.min(move ? move(active ?? -1, last) : (active ?? 0), last);
    const category = categories[next]!;
    const step = event.key === "ArrowUp" ? -1 : 1;
    const at = Math.min(
      isAcross && active !== null ? Math.max(aimed + step, 0) : aimed,
      category.values.length - 1,
    );
    activate(next);
    setAimed(at);
    setStatus(describeCategory(category, onPress ? category.values[at]?.key : undefined));
  };

  return (
    <>
      <div
        ref={ref}
        className="culmen-chart__plot"
        role={onPress ? "application" : "img"}
        tabIndex={0}
        aria-label={summary}
        data-active={active === null ? undefined : ""}
        data-pressable={onPress ? "" : undefined}
        onPointerMove={aim}
        onClick={click}
        onPointerLeave={() => activate(null)}
        onKeyDown={key}
        onBlur={() => activate(null)}
      >
        {width > 0 && (
          <svg
            className="culmen-chart__svg"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
          >
            <Backdrop layout={layout} />
            {current && kind !== "radar" && series.some(({ line }) => line !== null) && (
              <line
                className="culmen-chart__cursor"
                x1={current.x}
                x2={current.x}
                y1={layout.plot.top}
                y2={layout.plot.bottom}
              />
            )}
            {series.map(({ slot, area, line, dots, bars, points }, index) => (
              <g key={index} className="culmen-chart__series" data-series={slot}>
                <Trace area={area} line={line} dots={dots} isCased={lines.includes(slot)} />
                <Bars bars={bars} active={!onPress || isAimed(slot) ? active : null} />
                {line !== null && current?.values[slot - 1]?.text && (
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
                />
              ))}
            </g>
          </svg>
        )}
        {current && (
          <div
            className="culmen-chart__tooltip"
            data-side={current.x > width / 2 ? "start" : "end"}
            style={{ insetInlineStart: current.x, insetBlockStart: current.y }}
          >
            <div className="culmen-chart__tooltip-label">{current.label}</div>
            {current.values.map(({ slot, label, text }, index) => (
              <div
                key={index}
                className="culmen-chart__tooltip-row"
                data-series={slot}
                data-line={lines.includes(slot) ? "" : undefined}
                data-active={isAimed(slot) && current.values.length > 1 ? "" : undefined}
              >
                <span>{label}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {children}
      <div className="culmen-chart__status" aria-live="polite" ref={speaker}>
        {status}
      </div>
    </>
  );
}

interface RowProps {
  category: ChartCategory;
  index: number;
  onPress: Press | undefined;
}

const Row = memo(
  function Row({ category, index, onPress }: RowProps) {
    return (
      <tr>
        <th scope="row">{category.label}</th>
        {category.values.map(({ key, text }, at) => (
          <td key={at}>
            {onPress && text ? (
              <button
                type="button"
                className="culmen-chart__press"
                aria-label={describeCategory(category, key)}
                onClick={(event) => onPress(index, key, event.nativeEvent)}
              >
                {text}
              </button>
            ) : (
              text
            )}
          </td>
        ))}
      </tr>
    );
  },
  (before, after) =>
    before.category.label === after.category.label &&
    before.category.values === after.category.values &&
    before.index === after.index &&
    before.onPress === after.onPress,
);

interface DataTableProps {
  categories: readonly ChartCategory[];
  series: readonly ChartSeries[];
  xLabel: string;
  onPress: Press | undefined;
}

const DataTable = memo(function DataTable({ categories, series, xLabel, onPress }: DataTableProps) {
  return (
    <table className="culmen-chart__table">
      <thead>
        <tr>
          <th scope="col">{xLabel}</th>
          {series.map(({ label }, index) => (
            <th key={index} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {categories.map((category, index) => (
          <Row key={index} category={category} index={index} onPress={onPress} />
        ))}
      </tbody>
    </table>
  );
});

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
  const plot = useRef<HTMLDivElement>(null);
  const latest = useRef({ data, onPointPress });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const options = useKept<ChartOptions>({
    kind,
    data,
    x,
    series,
    targets: targets ?? [],
    stacked,
    ...size,
    ...(format ? { format } : {}),
  });
  const layout = useKept(useMemo(() => chartLayout(options), [options]));
  const lines = useMemo(() => lineSlots(kind, layout), [kind, layout]);
  const summary = useMemo(() => {
    const labels = layout.categories.map((category) => category.label);
    return chartSummary(options.kind, options.series, labels, layout.targets);
  }, [options, layout]);

  useLayoutEffect(() => {
    latest.current = { data, onPointPress };
  });

  useLayoutEffect(() => {
    const element = plot.current!;
    const measure = () =>
      setSize((last) =>
        keepEqual(last, { width: element.clientWidth, height: element.clientHeight }),
      );
    measure();
    const observer = new ResizeObserver(() => flushSync(measure));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const press = useCallback<Press>((index, key, event) => {
    const { data: rows, onPointPress: report } = latest.current;
    const row = rows[index];
    if (row) report?.({ index, row, series: key }, changeFrom("point-press", event));
  }, []);
  const onPress = onPointPress && press;

  const round = isRoundChart(kind);
  const names = round
    ? layout.slices.map((slice) => slice.label)
    : series.map((entry) =>
        entry.axis === "end" && kind !== "radar" && usesTwoAxes(series)
          ? t("chart.endAxis", { label: entry.label })
          : entry.label,
      );

  return (
    <figure
      ref={ref}
      className={classes("culmen-chart", className)}
      aria-label={label}
      data-kind={kind}
      data-stacked={stacked ? "" : undefined}
    >
      <Plot
        ref={plot}
        kind={kind}
        layout={layout}
        lines={lines}
        summary={summary}
        onPress={onPress}
      >
        {(round || series.length > 1) && (
          <ul className="culmen-chart__legend">
            {names.map((name, index) => (
              <li
                key={index}
                className="culmen-chart__legend-item"
                data-series={index + 1}
                data-line={lines.includes(index + 1) ? "" : undefined}
              >
                {name}
              </li>
            ))}
          </ul>
        )}
      </Plot>
      <details className="culmen-chart__data">
        <summary className="culmen-chart__data-toggle">{dataLabel ?? t("chart.showData")}</summary>
        <DataTable
          categories={layout.categories}
          series={options.series}
          xLabel={xLabel}
          onPress={onPress}
        />
      </details>
    </figure>
  );
}
