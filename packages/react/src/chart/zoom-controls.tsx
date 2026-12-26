"use client";

import { chartZoomMessages, type ChangeDetails } from "@culmen/core";
import type { ChartLayout, ChartOptions, ChartRange } from "@culmen/core/chart";
import {
  chartZoomState,
  stepChartZoom,
  watchChartZoom,
  type ChartZoomReason,
  type ChartZoomStep,
} from "@culmen/core/chart-zoom";
import { changeFrom } from "@culmen/core/controls";
import {
  chevronLeftIcon,
  chevronRightIcon,
  zoomInIcon,
  zoomOutIcon,
  type IconSource,
} from "@culmen/icons";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { ChartDesk } from "./frame.tsx";

export { zoomLayout } from "@culmen/core/chart-zoom";

export interface ZoomControlsProps {
  plot: RefObject<HTMLDivElement | null>;
  desk: RefObject<ChartDesk | null>;
  zoomable: boolean;
  options: ChartOptions;
  layout: ChartLayout;
  range: ChartRange | null;
  count: number;
  onRangeChange: (range: ChartRange | null, details: ChangeDetails) => void;
}

interface StepProps {
  className?: string;
  icon: IconSource;
  label: string;
  isUsable: boolean;
  onPress: (event: Event) => void;
}

function Step({ className, icon, label, isUsable, onPress }: StepProps) {
  return (
    <IconButton
      className={className}
      size="sm"
      icon={icon}
      aria-label={label}
      aria-disabled={isUsable ? undefined : "true"}
      onClick={(event) => isUsable && onPress(event.nativeEvent)}
    />
  );
}

export function ZoomControls({
  plot,
  desk,
  zoomable,
  options,
  layout,
  range,
  count,
  onRangeChange,
}: ZoomControlsProps) {
  const { t } = useMessages(chartZoomMessages);
  const isAsked = useRef(false);
  const state = chartZoomState(options, range);
  const [first, last] = [layout.categories[0], layout.categories.at(-1)];
  const part =
    state.isZoomed && first && last
      ? [
          t("chartZoom.shown", { shown: layout.categories.length, count }),
          t("chartZoom.part", { from: first.label, to: last.label }),
        ]
      : [];
  const said = part.join(", ") || t("chartZoom.whole", { count });

  const say = useEffectEvent((text: string) => {
    if (isAsked.current) desk.current?.say(text);
    isAsked.current = false;
  });
  useEffect(() => say(said), [said]);

  const step = (to: ChartZoomStep) => (event: Event) => {
    const isPan = to === "earlier" || to === "later";
    isAsked.current = true;
    onRangeChange(stepChartZoom(options, range, to), changeFrom(isPan ? "pan" : "zoom", event));
  };

  const given = useEffectEvent(() => ({ options, range, layout }));
  const change = useEffectEvent(
    (next: ChartRange | null, event: Event, reason: ChartZoomReason) => {
      isAsked.current = reason === "zoom" && event.type === "keydown";
      flushSync(() => onRangeChange(next, changeFrom(reason, event)));
    },
  );
  useEffect(() => {
    if (!zoomable) return;
    return watchChartZoom(plot.current!, {
      options: () => given().options,
      range: () => given().range,
      layout: () => given().layout,
      activeRow: () => desk.current?.activeRow() ?? null,
      change: (next, event, reason) => change(next, event, reason),
    });
  }, [zoomable, plot, desk]);

  return (
    <>
      {zoomable && state.isZoomed && (
        <div className="culmen-chart__window">
          <Step
            icon={chevronLeftIcon}
            label={t("chartZoom.earlier")}
            isUsable={state.start > 0}
            onPress={step("earlier")}
          />
          <Step
            icon={chevronRightIcon}
            label={t("chartZoom.later")}
            isUsable={state.end < state.count}
            onPress={step("later")}
          />
          <Button
            variant="outline"
            size="sm"
            aria-label={t("chartZoom.resetZoom")}
            onClick={(event) => {
              step("reset")(event.nativeEvent);
              plot.current?.focus({ preventScroll: true });
            }}
          >
            {t("chartZoom.reset")}
          </Button>
        </div>
      )}
      <p className="culmen-chart__part">
        {part.map((line, index) => (
          <span key={index}>{line} </span>
        ))}
      </p>
      {zoomable && (
        <div className="culmen-chart__zoom">
          <Step
            className="culmen-chart__quiet"
            icon={zoomOutIcon}
            label={t("chartZoom.zoomOut")}
            isUsable={state.isZoomed}
            onPress={step("out")}
          />
          <Step
            className="culmen-chart__quiet"
            icon={zoomInIcon}
            label={t("chartZoom.zoomIn")}
            isUsable={state.canZoomIn}
            onPress={step("in")}
          />
        </div>
      )}
    </>
  );
}
