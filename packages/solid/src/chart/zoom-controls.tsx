import { createEffect, createMemo, For, Show } from "solid-js";
import { chartZoomMessages, type ChangeDetails } from "@culmen/core";
import type { ChartLayout, ChartOptions, ChartRange } from "@culmen/core/chart";
import {
  chartZoomState,
  stepChartZoom,
  watchChartZoom,
  type ChartZoomStep,
} from "@culmen/core/chart-zoom";
import {
  chevronLeftIcon,
  chevronRightIcon,
  zoomInIcon,
  zoomOutIcon,
  type IconSource,
} from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { ChartDesk } from "./frame.tsx";

export { zoomLayout } from "@culmen/core/chart-zoom";

export interface ZoomControlsProps {
  plot: HTMLElement;
  desk: ChartDesk;
  zoomable: boolean;
  options: ChartOptions;
  layout: ChartLayout;
  range: ChartRange | null;
  count: number;
  onRangeChange: (range: ChartRange | null, details: ChangeDetails) => void;
}

const equalText = {
  equals: (last: string[], next: string[]) => last.join() === next.join(),
};

export function ZoomControls(props: ZoomControlsProps) {
  const { t } = useMessages(chartZoomMessages);
  let isAsked = false;

  const state = () => chartZoomState(props.options, props.range);
  const part = createMemo(() => {
    const [first, last] = [props.layout.categories[0], props.layout.categories.at(-1)];
    if (!state().isZoomed || !first || !last) return [];
    return [
      t("chartZoom.shown", { shown: props.layout.categories.length, count: props.count }),
      t("chartZoom.part", { from: first.label, to: last.label }),
    ];
  }, equalText);

  createEffect(part, (lines) => {
    if (isAsked) props.desk.say(lines.join(", ") || t("chartZoom.whole", { count: props.count }));
    isAsked = false;
  });

  const step = (to: ChartZoomStep, event: Event) => {
    const isPan = to === "earlier" || to === "later";
    isAsked = true;
    props.onRangeChange(
      stepChartZoom(props.options, props.range, to),
      changeFrom(isPan ? "pan" : "zoom", event),
    );
  };

  const watch = () =>
    watchChartZoom(props.plot, {
      options: () => props.options,
      range: () => props.range,
      layout: () => props.layout,
      activeRow: props.desk.activeRow,
      change: (range, event, reason) => {
        isAsked = reason === "zoom" && event.type === "keydown";
        props.onRangeChange(range, changeFrom(reason, event));
      },
    });
  createEffect(
    () => props.zoomable,
    (zoomable) => (zoomable ? watch() : undefined),
  );

  const Step = (button: {
    to: ChartZoomStep;
    icon: IconSource;
    label: string;
    isUsable: boolean;
    class?: string;
  }) => (
    <IconButton
      class={button.class}
      size="sm"
      icon={button.icon}
      aria-label={button.label}
      aria-disabled={button.isUsable ? undefined : "true"}
      onClick={(event) => button.isUsable && step(button.to, event)}
    />
  );

  return (
    <>
      <Show when={props.zoomable && state().isZoomed}>
        <div class="culmen-chart__window">
          <Step
            icon={chevronLeftIcon}
            to="earlier"
            label={t("chartZoom.earlier")}
            isUsable={state().start > 0}
          />
          <Step
            icon={chevronRightIcon}
            to="later"
            label={t("chartZoom.later")}
            isUsable={state().end < state().count}
          />
          <Button
            variant="outline"
            size="sm"
            aria-label={t("chartZoom.resetZoom")}
            onClick={(event) => {
              step("reset", event);
              props.plot.focus({ preventScroll: true });
            }}
          >
            {t("chartZoom.reset")}
          </Button>
        </div>
      </Show>
      <p class="culmen-chart__part">
        <For each={part()} keyed={false}>
          {(line) => <span>{line()} </span>}
        </For>
      </p>
      <Show when={props.zoomable}>
        <div class="culmen-chart__zoom">
          <Step
            class="culmen-chart__quiet"
            icon={zoomOutIcon}
            to="out"
            label={t("chartZoom.zoomOut")}
            isUsable={state().isZoomed}
          />
          <Step
            class="culmen-chart__quiet"
            icon={zoomInIcon}
            to="in"
            label={t("chartZoom.zoomIn")}
            isUsable={state().canZoomIn}
          />
        </div>
      </Show>
    </>
  );
}
