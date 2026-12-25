import { createPopoverController } from "@ui-sdk/solid/popover";
import { createEffect, createSignal, flush, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { tourMessages } from "@culmen/core";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { Popover, type PopoverContentProps } from "../popover/popover.tsx";
import type { TourStep } from "./tour.tsx";

export interface TourCardProps {
  attributes: JSX.HTMLAttributes<HTMLDivElement> & { class?: string };
  open: boolean;
  step: TourStep;
  index: number;
  total: number;
  onStep: (next: number, reason: string, event: Event) => void;
  onClose: (reason: string, event: Event) => void;
}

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

export function TourCard(props: TourCardProps) {
  const { t } = useMessages(tourMessages);
  const controller = createPopoverController();
  const [target, setTarget] = createSignal<HTMLElement>();
  const isLast = () => props.index === props.total - 1;
  let card: HTMLDivElement | undefined;
  let next: HTMLButtonElement | undefined;
  let spotlight: HTMLDivElement | undefined;
  let before: Element | null = null;
  let shown: { index: number; element: HTMLElement | undefined } | undefined;

  const middle = {
    getBoundingClientRect: () => ({
      x: innerWidth / 2,
      y: (innerHeight - (card?.offsetHeight ?? 0)) / 2 - gap,
      width: 0,
      height: 0,
    }),
  };

  createEffect(
    () => ({ open: props.open, index: props.index, wanted: props.step.target }),
    ({ open, index, wanted }) => {
      if (!open) {
        shown = undefined;
        return;
      }
      const show = () => {
        const element = find(wanted);
        if (shown?.index === index && shown.element === element) return;
        shown = { index, element };
        if (element && !isInView(element))
          element.scrollIntoView({
            block: "center",
            inline: "nearest",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        setTarget(element);
      };
      show();
      if (!wanted) return;
      const look = () => {
        if (!isVisible(shown?.element)) show();
      };
      const page = new MutationObserver(look);
      page.observe(document.body, { attributes: true, childList: true, subtree: true });
      addEventListener("transitionend", look);
      return () => {
        page.disconnect();
        removeEventListener("transitionend", look);
      };
    },
  );

  createEffect(
    () => ({ open: props.open, element: target() }),
    ({ open, element }) => {
      if (!open) return;
      const light = () => {
        if (!spotlight) return;
        const box = element?.getBoundingClientRect();
        const { style } = spotlight;
        style.left = `${box ? box.left - room : innerWidth / 2}px`;
        style.top = `${box ? box.top - room : innerHeight / 2}px`;
        style.width = `${box ? box.width + 2 * room : 0}px`;
        style.height = `${box ? box.height + 2 * room : 0}px`;
      };
      light();
      const sizes = new ResizeObserver(light);
      sizes.observe(document.body);
      if (element) sizes.observe(element);
      addEventListener("scroll", light, { capture: true, passive: true });
      addEventListener("resize", light);
      return () => {
        sizes.disconnect();
        removeEventListener("scroll", light, { capture: true });
        removeEventListener("resize", light);
      };
    },
  );

  createEffect(
    () => props.open,
    (open) => {
      if (!open) {
        controller.close();
        return;
      }
      before = document.activeElement;
      spotlight?.showPopover();
      void controller.open();
    },
  );

  const go = (step: number, reason: string, event: Event) => {
    props.onStep(step, reason, event);
    flush();
    if (card && !card.contains(document.activeElement)) next?.focus();
  };

  return (
    <>
      <Show when={props.open}>
        <div ref={spotlight} class="culmen-tour__spotlight" popover="manual" aria-hidden="true" />
      </Show>
      <Popover.Root
        controller={controller}
        onOpenChange={(open, { reason, event, cancel }) => {
          if (open || reason === "imperative") return;
          if (reason === "escape-key" && event) props.onClose(reason, event);
          cancel();
        }}
      >
        <Popover.Content
          {...(props.attributes as PopoverContentProps)}
          ref={[
            props.attributes.ref,
            (element: HTMLDivElement) => {
              card = element;
            },
          ]}
          class={["culmen-tour", props.attributes.class]}
          anchor={target() ?? middle}
          side={props.step.side ?? "bottom"}
          sideOffset={gap}
          initialFocus={() => next}
          finalFocus={() => (before instanceof HTMLElement ? before : null)}
        >
          <div
            class="culmen-tour__text"
            aria-live="polite"
            ref={createSpeaker(() => ({ level: "quiet", lasting: true }))}
          >
            <Popover.Title>{props.step.title}</Popover.Title>
            <Popover.Description>{props.step.description}</Popover.Description>
          </div>
          <div class="culmen-tour__footer" onKeyDown={ignoreHeldEnter}>
            <span class="culmen-tour__count">
              {t("tour.count", { step: props.index + 1, total: props.total })}
            </span>
            <Show when={!isLast()}>
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => props.onClose("skip-press", event)}
              >
                {t("tour.skip")}
              </Button>
            </Show>
            <Show when={props.index > 0}>
              <Button
                variant="outline"
                size="sm"
                onClick={(event) => go(props.index - 1, "back-press", event)}
              >
                {t("tour.back")}
              </Button>
            </Show>
            <Button
              ref={next}
              size="sm"
              onClick={(event) => {
                if (isLast()) props.onClose("done-press", event);
                else go(props.index + 1, "next-press", event);
              }}
            >
              {t(isLast() ? "tour.done" : "tour.next")}
            </Button>
          </div>
        </Popover.Content>
      </Popover.Root>
    </>
  );
}
