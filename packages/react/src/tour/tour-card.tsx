"use client";

import { tourMessages } from "@culmen/core";
import { createPopoverController } from "@ui-sdk/react/popover";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Popover, type PopoverContentProps } from "../popover/index.ts";
import { useSpeaker } from "../speak.ts";
import type { TourCardProps, TourStep } from "./types.ts";

const room = 4;
const gap = 12;

const isVisible = (element: HTMLElement | null | undefined) =>
  !!element?.checkVisibility({ visibilityProperty: true });

const find = (target: TourStep["target"]) => {
  const element =
    typeof target === "string" ? document.querySelector<HTMLElement>(target) : target?.();
  return element && isVisible(element) ? element : undefined;
};

const isInView = (element: HTMLElement) => {
  const { top, left, bottom, right } = element.getBoundingClientRect();
  return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth;
};

function TourText({ title, description }: Pick<TourStep, "title" | "description">) {
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet", lasting: true }));
  return (
    <div className="culmen-tour__text" aria-live="polite" ref={speaker}>
      <Popover.Title>{title}</Popover.Title>
      <Popover.Description>{description}</Popover.Description>
    </div>
  );
}

export function TourCard({
  className,
  open,
  step,
  index,
  total,
  onStep,
  onClose,
  ref,
  ...rest
}: TourCardProps) {
  const { t } = useMessages(tourMessages);
  const [controller] = useState(() => createPopoverController());
  const [target, setTarget] = useState<HTMLElement>();
  const card = useRef<HTMLDivElement>(null);
  const attachCard = useMemo(() => mergeRefs<HTMLDivElement | null>(card, ref), [ref]);
  const next = useRef<HTMLButtonElement>(null);
  const spotlight = useRef<HTMLDivElement>(null);
  const before = useRef<Element>(null);
  const shown = useRef<{ index: number; element: HTMLElement | undefined }>(undefined);
  const [middle] = useState(() => ({
    getBoundingClientRect: () => ({
      x: innerWidth / 2,
      y: (innerHeight - (card.current?.offsetHeight ?? 0)) / 2 - gap,
      width: 0,
      height: 0,
    }),
  }));
  const isLast = index === total - 1;
  const { target: wanted } = step;

  const raise = useCallback((element: HTMLDivElement) => {
    spotlight.current = element;
    if (!card.current?.contains(document.activeElement)) before.current = document.activeElement;
    element.showPopover();
    return () => {
      spotlight.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      shown.current = undefined;
      return;
    }
    const show = (draw: (change: () => void) => void) => {
      const element = find(wanted);
      if (shown.current?.index === index && shown.current.element === element) return;
      shown.current = { index, element };
      if (element && !isInView(element))
        element.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      draw(() => setTarget(element));
    };
    show((change) => change());
    if (!wanted) return;
    let isOver = false;
    const look = () => {
      if (!isOver && !isVisible(shown.current?.element)) show(flushSync);
    };
    queueMicrotask(look);
    const page = new MutationObserver(look);
    page.observe(document.body, { attributes: true, childList: true, subtree: true });
    addEventListener("transitionend", look);
    return () => {
      isOver = true;
      page.disconnect();
      removeEventListener("transitionend", look);
    };
  }, [open, index, wanted]);

  useLayoutEffect(() => {
    if (!open) return;
    const light = () => {
      if (!spotlight.current) return;
      const box = target?.getBoundingClientRect();
      const { style } = spotlight.current;
      style.left = `${box ? box.left - room : innerWidth / 2}px`;
      style.top = `${box ? box.top - room : innerHeight / 2}px`;
      style.width = `${box ? box.width + 2 * room : 0}px`;
      style.height = `${box ? box.height + 2 * room : 0}px`;
    };
    light();
    const sizes = new ResizeObserver(light);
    sizes.observe(document.body);
    if (target) sizes.observe(target);
    addEventListener("scroll", light, { capture: true, passive: true });
    addEventListener("resize", light);
    return () => {
      sizes.disconnect();
      removeEventListener("scroll", light, { capture: true });
      removeEventListener("resize", light);
    };
  }, [open, target]);

  useLayoutEffect(() => {
    if (open) void controller.open();
    else controller.close();
  }, [open, controller]);

  const go = (to: number, reason: string, event: Event) => {
    flushSync(() => onStep(to, reason, event));
    if (card.current && !card.current.contains(document.activeElement)) next.current?.focus();
  };

  return (
    <>
      {open && (
        <div ref={raise} className="culmen-tour__spotlight" popover="manual" aria-hidden="true" />
      )}
      <Popover.Root
        controller={controller}
        onOpenChange={(isOpening, { reason, event, cancel }) => {
          if (isOpening || reason === "imperative") return;
          if (reason === "escape-key" && event) onClose(reason, event);
          cancel();
        }}
      >
        <Popover.Content
          {...(rest as PopoverContentProps)}
          ref={attachCard}
          className={classes("culmen-tour", className)}
          anchor={target ?? middle}
          side={step.side ?? "bottom"}
          sideOffset={gap}
          initialFocus={() => next.current}
          finalFocus={() => (before.current instanceof HTMLElement ? before.current : null)}
        >
          <TourText title={step.title} description={step.description} />
          <div className="culmen-tour__footer" onKeyDown={ignoreHeldEnter}>
            <span className="culmen-tour__count">
              {t("tour.count", { step: index + 1, total })}
            </span>
            {!isLast && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => onClose("skip-press", event.nativeEvent)}
              >
                {t("tour.skip")}
              </Button>
            )}
            {index > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={(event) => go(index - 1, "back-press", event.nativeEvent)}
              >
                {t("tour.back")}
              </Button>
            )}
            <Button
              ref={next}
              size="sm"
              onClick={(event) => {
                if (isLast) onClose("done-press", event.nativeEvent);
                else go(index + 1, "next-press", event.nativeEvent);
              }}
            >
              {t(isLast ? "tour.done" : "tour.next")}
            </Button>
          </div>
        </Popover.Content>
      </Popover.Root>
    </>
  );
}
