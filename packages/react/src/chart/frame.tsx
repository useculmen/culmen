"use client";

import { chartMessages, keepEqual } from "@culmen/core";
import {
  describeCategory,
  type ChartCategory,
  type ChartSpot,
  type ChartTableRow,
  type ChartTone,
} from "@culmen/core/chart";
import {
  memo,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";

export type ChartReport = (row: number, series: string, event: Event) => void;

export interface ChartLegendEntry {
  label: string;
  slot: number;
  tone?: ChartTone;
}

export interface ChartMarks {
  active: number | null;
  isAimed: (slot: number) => boolean;
  activate: (index: number) => void;
  press: (index: number, event: Event) => void;
}

export interface ChartDesk {
  activeRow: () => number | null;
  say: (text: string) => void;
}

const moves: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => Math.min(index + 1, last),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function usePlot() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0, fontSize: 12 });

  useLayoutEffect(() => {
    const element = ref.current!;
    const measure = () =>
      setSize((last) =>
        keepEqual(last, {
          width: element.clientWidth,
          height: element.clientHeight,
          fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
        }),
      );
    measure();
    const observer = new ResizeObserver(() => flushSync(measure));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, size };
}

interface PlotProps {
  plot: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  summary: string;
  stops: readonly ChartCategory[];
  lines: readonly number[];
  locate: (x: number, y: number) => ChartSpot | undefined;
  onPress: ChartReport | undefined;
  desk?: Ref<ChartDesk> | undefined;
  tools?: ReactNode;
  draw: (marks: ChartMarks) => ReactNode;
  children: ReactNode;
}

function Plot({
  plot,
  width,
  height,
  summary,
  stops,
  lines,
  locate,
  onPress,
  desk,
  tools,
  draw,
  children,
}: PlotProps) {
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [aimed, setAimed] = useState(0);
  const [status, setStatus] = useState("");
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const place = activeRow === null ? -1 : stops.findIndex(({ row }) => row === activeRow);
  const active = place < 0 ? null : place;
  const current = stops[place];
  const isAimed = (slot: number) => onPress !== undefined && aimed === slot - 1;

  useImperativeHandle(desk, () => ({ activeRow: () => activeRow, say: setStatus }), [activeRow]);

  const activate = (index: number | null) => {
    const row = index === null ? null : (stops[index]?.row ?? null);
    if (row !== activeRow) setActiveRow(row);
  };

  const aim = (event: MouseEvent<HTMLElement>) => {
    if (stops.length === 0) return undefined;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const spot = locate(event.clientX - left, event.clientY - top);
    if (!spot) return undefined;
    activate(spot.index);
    if (onPress && spot.at !== aimed) setAimed(spot.at);
    return spot;
  };

  const press = (index: number, at: number, event: Event) => {
    const category = stops[index];
    const value = category?.values[Math.min(at, category.values.length - 1)];
    if (value?.slot && value.text) onPress?.(category!.row, value.key, event);
  };

  const pressMark = (index: number, event: Event) => press(index, 0, event);

  const click = (event: MouseEvent<HTMLElement>) => {
    if (!onPress) return;
    const spot = aim(event);
    if (spot) press(spot.index, spot.at, event.nativeEvent);
  };

  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") return activate(null);
    const last = stops.length - 1;
    if (last < 0) return;
    if (onPress && active !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return press(active, aimed, event.nativeEvent);
    }
    const isAcross = onPress && (event.key === "ArrowUp" || event.key === "ArrowDown");
    const move = moves[event.key];
    if (!move && !isAcross) return;
    event.preventDefault();
    const next = Math.min(move ? move(active ?? -1, last) : (active ?? 0), last);
    const category = stops[next]!;
    const step = event.key === "ArrowUp" ? -1 : 1;
    const at = Math.min(
      isAcross && active !== null ? Math.max(aimed + step, 0) : aimed,
      category.values.findLastIndex(({ slot }) => slot > 0),
    );
    activate(next);
    setAimed(at);
    setStatus(describeCategory(category, onPress ? category.values[at]?.key : undefined));
  };

  return (
    <>
      {tools && <div className="culmen-chart__tools">{tools}</div>}
      <div
        ref={plot}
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
            {draw({ active, isAimed, activate, press: pressMark })}
          </svg>
        )}
        {current && (
          <div
            className="culmen-chart__tooltip"
            data-side={current.x > width / 2 ? "start" : "end"}
            style={{ left: current.x, insetBlockStart: current.y }}
          >
            <div className="culmen-chart__tooltip-label">{current.label}</div>
            {current.values.map(({ slot, label, text, tone }, index) => (
              <div
                key={index}
                className="culmen-chart__tooltip-row"
                data-series={slot || undefined}
                data-tone={tone}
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
  category: ChartTableRow;
  onPress: ChartReport | undefined;
}

const Row = memo(
  function Row({ category, onPress }: RowProps) {
    return (
      <tr>
        <th scope="row">{category.label}</th>
        {category.values.map(({ key, slot, text }, at) => (
          <td key={at}>
            {onPress && slot && text ? (
              <button
                type="button"
                className="culmen-chart__press"
                aria-label={describeCategory(category, key)}
                onClick={(event) => onPress(category.row, key, event.nativeEvent)}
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
    before.category.row === after.category.row &&
    before.onPress === after.onPress,
);

interface DataTableProps {
  rows: readonly ChartTableRow[];
  columns: readonly string[];
  rowLabel: string;
  onPress: ChartReport | undefined;
}

const DataTable = memo(function DataTable({ rows, columns, rowLabel, onPress }: DataTableProps) {
  return (
    <table className="culmen-chart__table">
      <thead>
        <tr>
          <th scope="col">{rowLabel}</th>
          {columns.map((label, index) => (
            <th key={index} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((category, index) => (
          <Row key={index} category={category} onPress={onPress} />
        ))}
      </tbody>
    </table>
  );
});

interface FrameProps extends Omit<PlotProps, "plot" | "children" | "draw"> {
  savable: boolean;
  fileName: string | undefined;
  "aria-label": string;
  attributes: ComponentPropsWithRef<"figure">;
  className: string | undefined;
  kind: string | undefined;
  stacked: boolean | undefined;
  plot: RefObject<HTMLDivElement | null>;
  rows: readonly ChartTableRow[];
  rowLabel: string;
  columns: readonly string[];
  legend: readonly ChartLegendEntry[];
  dataLabel: string | undefined;
  children: PlotProps["draw"];
}

const loadSaving = () => import("./save-menu.tsx");

const useSaving = (isWanted: boolean) => {
  const [saving, setSaving] = useState<Awaited<ReturnType<typeof loadSaving>>>();
  useEffect(() => {
    if (isWanted)
      loadSaving().then(
        (part) => setSaving(part),
        () => {},
      );
  }, [isWanted]);
  return saving;
};

export function ChartFrame({
  "aria-label": label,
  attributes,
  className,
  kind,
  stacked,
  plot,
  width,
  height,
  summary,
  stops,
  rows,
  rowLabel,
  columns,
  legend,
  lines,
  dataLabel,
  locate,
  onPress,
  desk,
  savable,
  fileName,
  tools,
  children,
}: FrameProps) {
  const { t } = useMessages(chartMessages);
  const saving = useSaving(savable);
  return (
    <figure
      {...attributes}
      className={classes("culmen-chart", className)}
      aria-label={label}
      data-kind={kind}
      data-stacked={stacked ? "" : undefined}
    >
      <Plot
        plot={plot}
        width={width}
        height={height}
        summary={summary}
        stops={stops}
        lines={lines}
        locate={locate}
        onPress={onPress}
        desk={desk}
        tools={
          (tools || savable) && (
            <>
              {tools}
              {savable && saving && <saving.SaveMenu name={fileName ?? label} />}
            </>
          )
        }
        draw={children}
      >
        {legend.length > 0 && (
          <ul className="culmen-chart__legend">
            {legend.map((entry, index) => (
              <li
                key={index}
                className="culmen-chart__legend-item"
                data-series={entry.slot}
                data-tone={entry.tone}
                data-line={lines.includes(entry.slot) ? "" : undefined}
              >
                {entry.label}
              </li>
            ))}
          </ul>
        )}
      </Plot>
      <details className="culmen-chart__data">
        <summary className="culmen-chart__data-toggle">{dataLabel ?? t("chart.showData")}</summary>
        <DataTable rows={rows} columns={columns} rowLabel={rowLabel} onPress={onPress} />
      </details>
    </figure>
  );
}
