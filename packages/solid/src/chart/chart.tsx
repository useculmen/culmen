import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import {
  chartLayout,
  chartSummary,
  describeCategory,
  isRoundChart,
  nearestCategory,
  type ChartRow,
  type ChartSeries,
} from "@culmen/core/chart";
import { chartMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/chart";
import { useMessages } from "../locale/locale.tsx";

type ChartSpecProps = SpecProps<typeof spec>;

export type ChartKind = NonNullable<ChartSpecProps["kind"]>;

export interface ChartProps extends ChartSpecProps {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  xLabel?: string;
  format?: (value: number) => string;
  dataLabel?: string;
  class?: string;
}

const keys: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => Math.min(index + 1, last),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function Chart(props: ChartProps) {
  const { t } = useMessages(chartMessages);
  const [size, setSize] = createSignal({ width: 0, height: 0 });
  const [active, setActive] = createSignal<number | null>(null);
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
  const traced = () => kind() !== "bar" && !round();
  const layout = createMemo(() =>
    chartLayout({
      kind: kind(),
      data: props.data,
      x: props.x,
      series: props.series,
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
    );

  const point = (event: PointerEvent) => {
    if (round()) return;
    const { left, top } = plot.getBoundingClientRect();
    setActive(nearestCategory(layout(), event.clientX - left, event.clientY - top));
  };

  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const move = keys[event.key];
    if (!move) return;
    event.preventDefault();
    const next = move(active() ?? -1, layout().categories.length - 1);
    setActive(next);
    setStatus(describeCategory(layout().categories[next]!));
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
        role="img"
        tabindex="0"
        aria-label={summary()}
        data-active={active() === null ? undefined : ""}
        onPointerMove={point}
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
            <Show when={traced() && kind() !== "radar" && current()}>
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
                  <Show when={series().line}>
                    {(path) => <path class="culmen-chart__line" d={path()} />}
                  </Show>
                  <For each={series().bars} keyed={false}>
                    {(bar, index) => (
                      <path
                        class="culmen-chart__bar"
                        d={bar().path}
                        data-active={active() === index ? "" : undefined}
                      />
                    )}
                  </For>
                  <For each={series().dots} keyed={false}>
                    {(dot) => (
                      <circle class="culmen-chart__marker" cx={dot().x} cy={dot().y} r="4" />
                    )}
                  </For>
                  <Show when={traced() && current()?.values[series().slot - 1]?.text}>
                    <circle
                      class="culmen-chart__marker"
                      cx={series().points[active()!]?.x}
                      cy={series().points[active()!]?.y}
                      r="4"
                    />
                  </Show>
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
                  <div class="culmen-chart__tooltip-row" data-series={value().slot}>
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
          <For each={round() ? layout().slices : props.series} keyed={false}>
            {(entry, index) => (
              <li class="culmen-chart__legend-item" data-series={index + 1}>
                {entry().label}
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div class="culmen-chart__status" aria-live="polite">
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
              {(category) => (
                <tr>
                  <th scope="row">{category().label}</th>
                  <For each={category().values} keyed={false}>
                    {(value) => <td>{value().text}</td>}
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
