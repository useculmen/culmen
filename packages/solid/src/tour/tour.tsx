import { createEffect, createMemo, createSignal, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails } from "@culmen/core";
import { changeFrom } from "../change.ts";
import type { PopoverSide } from "../popover/popover.tsx";
import type { TourCard } from "./tour-card.tsx";

export interface TourStep {
  target?: string | (() => HTMLElement | null | undefined);
  title: JSX.Element;
  description: JSX.Element;
  side?: PopoverSide;
}

export interface TourProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  class?: string;
  steps: readonly TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number, details: ChangeDetails) => void;
}

export function Tour(props: TourProps) {
  const merged = merge({ defaultOpen: false, defaultStep: 0 } as const, props);
  const rest = omit(
    props,
    "steps",
    "open",
    "defaultOpen",
    "onOpenChange",
    "step",
    "defaultStep",
    "onStepChange",
  );
  const [ownOpen, setOwnOpen] = createSignal<boolean>();
  const [ownStep, setOwnStep] = createSignal<number>();
  const [loaded, setLoaded] = createSignal<{ Card: typeof TourCard }>();
  const open = createMemo(
    () => merged.steps.length > 0 && (merged.open ?? ownOpen() ?? merged.defaultOpen),
  );
  const step = () =>
    Math.max(0, Math.min(merged.step ?? ownStep() ?? merged.defaultStep, merged.steps.length - 1));
  let loading = false;

  createEffect(open, (now) => {
    if (!now) return;
    setOwnStep(undefined);
    if (loading) return;
    loading = true;
    import("./tour-card.tsx").then(
      ({ TourCard: Card }) => setLoaded({ Card }),
      () => {
        loading = false;
        setOwnOpen(false);
      },
    );
  });

  const close = (reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    merged.onOpenChange?.(false, details);
    if (!details.canceled) setOwnOpen(false);
  };

  const go = (next: number, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    merged.onStepChange?.(next, details);
    if (!details.canceled) setOwnStep(next);
  };

  return (
    <Show when={loaded()} keyed>
      {({ Card }) => (
        <Show when={merged.steps[step()]}>
          {(current) => (
            <Card
              attributes={rest}
              open={open()}
              step={current()}
              index={step()}
              total={merged.steps.length}
              onStep={go}
              onClose={close}
            />
          )}
        </Show>
      )}
    </Show>
  );
}
