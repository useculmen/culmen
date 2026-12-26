import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  describeCategory,
  type ChartCategory,
  type ChartSpot,
  type ChartTableRow,
  type ChartTone,
} from "@culmen/core/chart";
import { chartMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

export interface ChartLegendEntry {
  label: string;
  slot: number;
  tone?: ChartTone;
}

export interface ChartMarks {
  active: () => number | null;
  isAimed: (slot: number) => boolean;
  isMarked: (index: number, slot: number) => "" | undefined;
  activate: (index: number) => void;
  press: (index: number, event: Event) => void;
}

export interface ChartDesk {
  activeRow: () => number | null;
  say: (text: string) => void;
}

interface FrameProps {
  "aria-label": string;
  attributes: JSX.HTMLAttributes<HTMLElement>;
  class: string | undefined;
  kind: string | undefined;
  stacked: boolean | undefined;
  plot: ReturnType<typeof createPlot>;
  width: number;
  height: number;
  summary: string;
  stops: readonly ChartCategory[];
  rows: readonly ChartTableRow[];
  rowLabel: string;
  columns: readonly string[];
  legend: readonly ChartLegendEntry[];
  lines: readonly number[];
  dataLabel: string | undefined;
  savable: boolean | undefined;
  fileName: string | undefined;
  tools?: ((desk: ChartDesk) => JSX.Element) | undefined;
  locate: (x: number, y: number) => ChartSpot | undefined;
  onPress: ((row: number, series: string, event: Event) => void) | undefined;
  children: (marks: ChartMarks) => JSX.Element;
}

const moves: Record<string, (index: number, last: number) => number> = {
  ArrowRight: (index, last) => Math.min(index + 1, last),
  ArrowLeft: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function createPlot() {
  const [size, setSize] = createSignal({ width: 0, height: 0, fontSize: 12 });
  let element!: HTMLDivElement;

  onSettled(() => {
    const measure = () =>
      setSize({
        width: element.clientWidth,
        height: element.clientHeight,
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  });

  return { size, element: () => element, ref: (plot: HTMLDivElement) => (element = plot) };
}

export function ChartFrame(props: FrameProps) {
  const { t } = useMessages(chartMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [activeRow, setActiveRow] = createSignal<number | null>(null);
  const [aimed, setAimed] = createSignal(0);
  const [status, setStatus] = createSignal("");

  const [saving, setSaving] = createSignal<typeof import("./save-menu.tsx")>();
  createEffect(
    () => props.savable,
    (savable) => {
      if (savable)
        import("./save-menu.tsx").then(
          (part) => setSaving(() => part),
          () => {},
        );
    },
  );

  const pressable = () => props.onPress !== undefined;
  const active = createMemo(() => {
    const row = activeRow();
    const index = row === null ? -1 : props.stops.findIndex((stop) => stop.row === row);
    return index < 0 ? null : index;
  });
  const setActive = (index: number | null) =>
    setActiveRow(index === null ? null : (props.stops[index]?.row ?? null));
  const current = () => {
    const index = active();
    return index === null ? undefined : props.stops[index];
  };
  const isAimed = (slot: number) => pressable() && aimed() === slot - 1;
  const isMarked = (index: number, slot: number) =>
    active() === index && (!pressable() || isAimed(slot)) ? "" : undefined;
  const lineMark = (slot: number) => (props.lines.includes(slot) ? "" : undefined);

  const aim = (event: MouseEvent & { currentTarget: HTMLElement }) => {
    if (props.stops.length === 0) return undefined;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const spot = props.locate(event.clientX - left, event.clientY - top);
    if (!spot) return undefined;
    setActive(spot.index);
    if (pressable()) setAimed(spot.at);
    return spot;
  };

  const press = (category: ChartTableRow | undefined, at: number, event: Event) => {
    const value = category?.values[Math.min(at, category.values.length - 1)];
    if (value?.slot && value.text) props.onPress?.(category!.row, value.key, event);
  };

  const click = (event: MouseEvent & { currentTarget: HTMLElement }) => {
    if (!pressable()) return;
    const spot = aim(event);
    if (spot) press(props.stops[spot.index], spot.at, event);
  };

  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const last = props.stops.length - 1;
    if (last < 0) return;
    const index = active();
    if (pressable() && index !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return press(props.stops[index], aimed(), event);
    }
    const isAcross = pressable() && (event.key === "ArrowUp" || event.key === "ArrowDown");
    const move = moves[event.key];
    if (!move && !isAcross) return;
    event.preventDefault();
    const next = Math.min(move ? move(index ?? -1, last) : (index ?? 0), last);
    const category = props.stops[next]!;
    const step = event.key === "ArrowUp" ? -1 : 1;
    const at = Math.min(
      isAcross && index !== null ? Math.max(aimed() + step, 0) : aimed(),
      category.values.findLastIndex(({ slot }) => slot > 0),
    );
    setActive(next);
    setAimed(at);
    setStatus(describeCategory(category, pressable() ? category.values[at]?.key : undefined));
  };

  return (
    <figure
      {...props.attributes}
      class={["culmen-chart", props.class]}
      aria-label={props["aria-label"]}
      data-kind={props.kind}
      data-stacked={props.stacked ? "" : undefined}
    >
      <Show when={props.tools || props.savable}>
        <div class="culmen-chart__tools">
          {props.tools?.({ activeRow, say: setStatus })}
          <Show when={props.savable && saving()} keyed>
            {({ SaveMenu }) => <SaveMenu name={props.fileName ?? props["aria-label"]} />}
          </Show>
        </div>
      </Show>
      <div
        ref={props.plot.ref}
        class="culmen-chart__plot"
        role={pressable() ? "application" : "img"}
        tabindex="0"
        aria-label={props.summary}
        data-active={active() === null ? undefined : ""}
        data-pressable={pressable() ? "" : undefined}
        onPointerMove={aim}
        onClick={click}
        onPointerLeave={() => setActive(null)}
        onKeyDown={key}
        onBlur={() => setActive(null)}
      >
        <Show when={props.width > 0}>
          <svg
            class="culmen-chart__svg"
            width={props.width}
            height={props.height}
            viewBox={`0 0 ${props.width} ${props.height}`}
            aria-hidden="true"
          >
            {props.children({
              active,
              isAimed,
              isMarked,
              activate: setActive,
              press: (index, event) => press(props.stops[index], 0, event),
            })}
          </svg>
        </Show>
        <Show when={current()}>
          {(category) => (
            <div
              class="culmen-chart__tooltip"
              data-side={category().x > props.width / 2 ? "start" : "end"}
              style={{
                left: `${category().x}px`,
                "inset-block-start": `${category().y}px`,
              }}
            >
              <div class="culmen-chart__tooltip-label">{category().label}</div>
              <For each={category().values} keyed={false}>
                {(value) => (
                  <div
                    class="culmen-chart__tooltip-row"
                    data-series={value().slot || undefined}
                    data-tone={value().tone}
                    data-line={lineMark(value().slot)}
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
      <Show when={props.legend.length > 0}>
        <ul class="culmen-chart__legend">
          <For each={props.legend} keyed={false}>
            {(entry) => (
              <li
                class="culmen-chart__legend-item"
                data-series={entry().slot}
                data-tone={entry().tone}
                data-line={lineMark(entry().slot)}
              >
                {entry().label}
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
              <th scope="col">{props.rowLabel}</th>
              <For each={props.columns} keyed={false}>
                {(column) => <th scope="col">{column()}</th>}
              </For>
            </tr>
          </thead>
          <tbody>
            <For each={props.rows} keyed={false}>
              {(row) => (
                <tr>
                  <th scope="row">{row().label}</th>
                  <For each={row().values} keyed={false}>
                    {(value, at) => (
                      <td>
                        <Show
                          when={pressable() && value().slot && value().text}
                          fallback={value().text}
                        >
                          <button
                            type="button"
                            class="culmen-chart__press"
                            aria-label={describeCategory(row(), value().key)}
                            onClick={(event) => press(row(), at, event)}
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
