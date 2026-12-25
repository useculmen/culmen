import { createMemo, createUniqueId, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { heatmapLayout, heatmapLevels } from "@culmen/core/heatmap";
import { useLocale } from "../locale/use-locale.ts";

export interface HeatmapProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  caption: string;
  data: readonly Readonly<Record<string, unknown>>[];
  x: string;
  y: string;
  value: string;
  xLabel?: string;
  yLabel?: string;
  format?: Intl.NumberFormatOptions;
  min?: number;
  max?: number;
}

export function Heatmap(props: HeatmapProps) {
  const { locale } = useLocale();
  const rest = omit(
    props,
    "caption",
    "data",
    "x",
    "y",
    "value",
    "xLabel",
    "yLabel",
    "format",
    "min",
    "max",
    "class",
  );
  const captionId = createUniqueId();
  const layout = createMemo(() => heatmapLayout(props));
  const number = createMemo(() => new Intl.NumberFormat(locale(), props.format));
  return (
    <div
      {...rest}
      class={["culmen-heatmap", props.class]}
      data-scale={layout().twoSided ? "two-sided" : undefined}
    >
      <div class="culmen-heatmap__scroll" role="region" tabindex="0" aria-labelledby={captionId}>
        <table class="culmen-heatmap__table">
          <caption class="culmen-heatmap__caption" id={captionId}>
            <span class="culmen-heatmap__title">{props.caption}</span>
          </caption>
          <thead>
            <Show when={props.xLabel !== undefined && layout().columns.length > 0}>
              <tr>
                <td class="culmen-heatmap__axis" />
                <th class="culmen-heatmap__axis" scope="colgroup" colspan={layout().columns.length}>
                  {props.xLabel}
                </th>
              </tr>
            </Show>
            <tr>
              <Show
                when={props.yLabel !== undefined}
                fallback={<td class="culmen-heatmap__axis" />}
              >
                <th class="culmen-heatmap__axis" scope="col">
                  {props.yLabel}
                </th>
              </Show>
              <For each={layout().columns} keyed={false}>
                {(column) => (
                  <th class="culmen-heatmap__column" scope="col">
                    <span class="culmen-heatmap__label">{column()}</span>
                  </th>
                )}
              </For>
            </tr>
          </thead>
          <tbody>
            <For each={layout().rows} keyed={false}>
              {(row) => (
                <tr>
                  <th class="culmen-heatmap__row" scope="row">
                    <span class="culmen-heatmap__label">{row().label}</span>
                  </th>
                  <For each={row().cells} keyed={false}>
                    {(cell) => (
                      <td class="culmen-heatmap__cell" data-level={cell()?.level}>
                        {cell() === undefined ? "" : number().format(cell()!.value)}
                      </td>
                    )}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <Show when={layout().low !== undefined}>
        <div class="culmen-heatmap__legend" aria-hidden="true">
          <span class="culmen-heatmap__end">{number().format(layout().low!)}</span>
          <For each={heatmapLevels}>
            {(level) => (
              <Show
                when={level === 3 && layout().twoSided}
                fallback={<span class="culmen-heatmap__step" data-level={level} />}
              >
                <span class="culmen-heatmap__zero" data-level={level}>
                  {number().format(0)}
                </span>
              </Show>
            )}
          </For>
          <span class="culmen-heatmap__end">{number().format(layout().high!)}</span>
        </div>
      </Show>
    </div>
  );
}
