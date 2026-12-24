import { createMemo, createSignal, flush, For, onSettled, Show } from "solid-js";
import {
  chartLayout,
  chartSummary,
  describeCategory,
  isRoundChart,
  nearestCategory,
  nearestValue,
  usesTwoAxes,
  type ChartRow,
  type ChartSeries,
  type ChartTarget,
} from "@culmen/core/chart";
import { chartMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/chart";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type ChartSpecProps = SpecProps<typeof spec>;

export type ChartKind = NonNullable<ChartSpecProps["kind"]>;

export interface ChartPress {
  index: number;
  row: ChartRow;
  series: string;
}

export interface ChartProps extends ChartSpecProps {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  targets?: readonly ChartTarget[];
  onPointPress?: (point: ChartPress, details: ChangeDetails) => void;
  xLabel?: string;
  format?: (value: number) => string;
  dataLabel?: string;
  class?: string;
}

const moves: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => Math.min(index + 1, last),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function Chart(props: ChartProps) {
  const { t } = useMessages(chartMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [size, setSize] = createSignal({ width: 0, height: 0 });
  const [active, setActive] = createSignal<number | null>(null);
  const [aimed, setAimed] = createSignal(0);
  const [status, setStatus] = createSignal("");
  let plot!: HTMLDivElement;

  onSettled(() => {
    const measure = () => setSize({ width: plot.clientWidth, height: plot.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    return () => observer.disconnect();
  });

  const kind = () => props.kind ?? "bar";
  const round = () => isRoundChart(kind());
  const pressable = () => props.onPointPress !== undefined;
  const layout = createMemo(() =>
    chartLayout({
      kind: kind(),
      data: props.data,
      x: props.x,
      series: props.series,
      targets: props.targets ?? [],
      stacked: props.stacked ?? false,
      width: size().width,
      height: size().height,
      ...(props.format ? { format: props.format } : {}),
    }),
  );
  const current = () => {
    const index = active();
    return index === null ? undefined : layout().categories[index];
  };
  const summary = () =>
    chartSummary(
      kind(),
      props.series,
      layout().categories.map((category) => category.label),
      layout().targets,
    );
  const isMixed = () =>
    layout().series.some(({ line }) => line === null) && layout().series.some(({ line }) => line);
  const isLine = (slot: number) =>
    isMixed() && (props.series[slot - 1]?.kind ?? kind()) === "line" ? "" : undefined;
  const names = () =>
    props.series.map(({ label, axis }) =>
      axis === "end" && kind() !== "radar" && usesTwoAxes(props.series)
        ? t("chart.endAxis", { label })
        : label,
    );
  const isAimed = (slot: number) => pressable() && aimed() === slot - 1;

  const aim = (event: MouseEvent) => {
    if (round() || layout().categories.length === 0) return;
    const { left, top } = plot.getBoundingClientRect();
    const [x, y] = [event.clientX - left, event.clientY - top];
    const next = nearestCategory(layout(), x, y);
    setActive(next);
    if (pressable()) setAimed(nearestValue(layout(), next, x, y));
  };

  const press = (index: number, at: number, event: Event) => {
    const value = layout().categories[index]?.values[at];
    const row = props.data[index];
    if (!value?.text || !row) return;
    props.onPointPress?.({ index, row, series: value.key }, changeFrom("point-press", event));
  };

  const click = (event: MouseEvent) => {
    if (!pressable()) return;
    if (round()) {
      const slice = (event.target as Element).closest<SVGElement>(".culmen-chart__slice");
      if (slice) press(Number(slice.dataset.series) - 1, 0, event);
      return;
    }
    aim(event);
    flush();
    press(active() ?? -1, aimed(), event);
  };

  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const last = layout().categories.length - 1;
    if (last < 0) return;
    const index = active();
    if (pressable() && index !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return press(index, round() ? 0 : aimed(), event);
    }
    const isAcross = pressable() && (event.key === "ArrowUp" || event.key === "ArrowDown");
    const move = moves[event.key];
    if (!move && !isAcross) return;
    event.preventDefault();
    const next = Math.min(move ? move(index ?? -1, last) : (index ?? 0), last);
    const { values } = layout().categories[next]!;
    const step = event.key === "ArrowUp" ? -1 : 1;
    const at =
      isAcross && index !== null
        ? Math.min(Math.max(aimed() + step, 0), values.length - 1)
        : Math.min(aimed(), values.length - 1);
    setActive(next);
    setAimed(at);
    setStatus(
      describeCategory(layout().categories[next]!, pressable() ? values[at]?.key : undefined),
    );
  };

  return (
    <figure
      class={["culmen-chart", props.class]}
      aria-label={props["aria-label"]}
      data-kind={kind()}
      data-stacked={props.stacked ? "" : undefined}
    >
      <div
        ref={plot}
        class="culmen-chart__plot"
        role={pressable() ? "application" : "img"}
        tabindex="0"
        aria-label={summary()}
        data-active={active() === null ? undefined : ""}
        data-pressable={pressable() ? "" : undefined}
        onPointerMove={aim}
        onClick={click}
        onPointerLeave={() => setActive(null)}
        onKeyDown={key}
        onBlur={() => setActive(null)}
      >
        <Show when={size().width > 0}>
          <svg
            class="culmen-chart__svg"
            width={layout().width}
            height={layout().height}
            viewBox={`0 0 ${layout().width} ${layout().height}`}
            aria-hidden="true"
          >
            <g class="culmen-chart__grid">
              <For each={layout().rings} keyed={false}>
                {(ring) => <path d={ring()} />}
              </For>
              <For each={layout().spokes} keyed={false}>
                {(spoke) => (
                  <line
                    x1={layout().center.x}
                    y1={layout().center.y}
                    x2={spoke().x}
                    y2={spoke().y}
                  />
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
                  <text x={tick().position} y={layout().height - 8}>
                    {tick().label}
                  </text>
                )}
              </For>
            </g>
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
                kind() !== "radar" && layout().series.some(({ line }) => line !== null) && current()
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
            <For each={layout().series} keyed={false}>
              {(series) => (
                <g class="culmen-chart__series" data-series={series().slot}>
                  <Show when={series().area}>
                    {(path) => <path class="culmen-chart__area" d={path()} />}
                  </Show>
                  <Show when={isLine(series().slot) === "" && series().line}>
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
                        data-active={
                          active() === index && (!pressable() || isAimed(series().slot))
                            ? ""
                            : undefined
                        }
                      />
                    )}
                  </For>
                  <For each={series().dots} keyed={false}>
                    {(dot) => (
                      <circle class="culmen-chart__marker" cx={dot().x} cy={dot().y} r="4" />
                    )}
                  </For>
                  <Show when={series().line !== null && current()?.values[series().slot - 1]?.text}>
                    <circle
                      class="culmen-chart__marker"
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
                    onPointerEnter={() => setActive(index)}
                  />
                )}
              </For>
            </g>
          </svg>
        </Show>
        <Show when={current()}>
          {(category) => (
            <div
              class="culmen-chart__tooltip"
              data-side={category().x > layout().width / 2 ? "start" : "end"}
              style={{
                "inset-inline-start": `${category().x}px`,
                "inset-block-start": `${category().y}px`,
              }}
            >
              <div class="culmen-chart__tooltip-label">{category().label}</div>
              <For each={category().values} keyed={false}>
                {(value) => (
                  <div
                    class="culmen-chart__tooltip-row"
                    data-series={value().slot}
                    data-line={isLine(value().slot)}
                    data-active={
                      isAimed(value().slot) && category().values.length > 1 ? "" : undefined
                    }
                  >
                    <span>{value().label}</span>
                    <span>{value().text}</span>
                  </div>
                )}
              </For>
            </div>
          )}
        </Show>
      </div>
      <Show when={round() || props.series.length > 1}>
        <ul class="culmen-chart__legend">
          <For each={round() ? layout().slices.map(({ label }) => label) : names()} keyed={false}>
            {(label, index) => (
              <li
                class="culmen-chart__legend-item"
                data-series={index + 1}
                data-line={isLine(index + 1)}
              >
                {label()}
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div class="culmen-chart__status" aria-live="polite" ref={speaker}>
        {status()}
      </div>
      <details class="culmen-chart__data">
        <summary class="culmen-chart__data-toggle">
          {props.dataLabel ?? t("chart.showData")}
        </summary>
        <table class="culmen-chart__table">
          <thead>
            <tr>
              <th scope="col">{props.xLabel ?? props.x}</th>
              <For each={props.series} keyed={false}>
                {(series) => <th scope="col">{series().label}</th>}
              </For>
            </tr>
          </thead>
          <tbody>
            <For each={layout().categories} keyed={false}>
              {(category, index) => (
                <tr>
                  <th scope="row">{category().label}</th>
                  <For each={category().values} keyed={false}>
                    {(value, at) => (
                      <td>
                        <Show when={pressable() && value().text} fallback={value().text}>
                          <button
                            type="button"
                            class="culmen-chart__press"
                            aria-label={describeCategory(category(), value().key)}
                            onClick={(event) => press(index, at, event)}
                          >
                            {value().text}
                          </button>
                        </Show>
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </details>
    </figure>
  );
}
