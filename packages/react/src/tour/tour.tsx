"use client";

import { changeFrom } from "@culmen/core/controls";
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { TourCardProps, TourProps } from "./types.ts";

const loadCard = () => import("./tour-card.tsx");

export function Tour({
  className,
  steps,
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  step: givenStep,
  defaultStep = 0,
  onStepChange,
}: TourProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [ownStep, setOwnStep] = useState<number>();
  const [loaded, setLoaded] = useState<{ Card: ComponentType<TourCardProps> }>();
  const loading = useRef(false);
  const open = steps.length > 0 && (givenOpen ?? ownOpen);
  const [wasOpen, setWasOpen] = useState(open);
  let own = ownStep;
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      own = undefined;
      setOwnStep(undefined);
    }
  }
  const index = Math.max(0, Math.min(givenStep ?? own ?? defaultStep, steps.length - 1));
  const step = steps[index];

  useEffect(() => {
    if (!open || loading.current) return;
    loading.current = true;
    loadCard().then(
      ({ TourCard: Card }) => setLoaded({ Card }),
      () => {
        loading.current = false;
        setOwnOpen(false);
      },
    );
  }, [open]);

  return (
    loaded &&
    step && (
      <loaded.Card
        className={className}
        open={open}
        step={step}
        index={index}
        total={steps.length}
        onStep={(next, reason, event) => {
          const details = changeFrom(reason, event);
          onStepChange?.(next, details);
          if (!details.canceled) setOwnStep(next);
        }}
        onClose={(reason, event) => {
          const details = changeFrom(reason, event);
          onOpenChange?.(false, details);
          if (!details.canceled) setOwnOpen(false);
        }}
      />
    )
  );
}
