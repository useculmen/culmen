import { createPopoverController } from "@ui-sdk/solid/popover";
import { children, createEffect, flush, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { coachmarkMessages } from "@culmen/core";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { useMessages } from "../locale/locale.tsx";
import { Popover, type PopoverSide } from "../popover/popover.tsx";
import { isShown } from "../shown.ts";

export interface CoachmarkCardProps {
  anchor: HTMLElement;
  dot: HTMLElement;
  open: boolean;
  title: string;
  description: JSX.Element;
  actions: JSX.Element;
  side: PopoverSide;
  nextFocus: () => HTMLElement;
  onClose: (reason: string, event: Event) => void;
}

function CardFooter(
  props: Pick<CoachmarkCardProps, "actions" | "onClose"> & {
    dismiss: (element: HTMLButtonElement) => void;
    onAction: (event: MouseEvent) => void;
  },
) {
  const { t } = useMessages(coachmarkMessages);
  const actions = children(() => props.actions);
  const hasActions = () => isShown(actions());
  return (
    <div class="culmen-coachmark__footer" onKeyDown={ignoreHeldEnter}>
      <Button
        ref={props.dismiss}
        size="sm"
        variant={hasActions() ? "ghost" : "solid"}
        onClick={(event) => props.onClose("close-press", event)}
      >
        {t("coachmark.dismiss")}
      </Button>
      <Show when={hasActions()}>
        <div class="culmen-coachmark__actions" onClick={(event) => props.onAction(event)}>
          {actions()}
        </div>
      </Show>
    </div>
  );
}

export function CoachmarkCard(props: CoachmarkCardProps) {
  const controller = createPopoverController();
  let card: HTMLDivElement | undefined;
  let dismiss: HTMLButtonElement | undefined;

  createEffect(
    () => props.open,
    (open) => {
      if (open) void controller.open();
      else controller.close();
    },
  );

  const isExpanded = () => props.dot.ariaExpanded === "true";

  const act = (event: MouseEvent) => {
    const control = (event.target as Element).closest("a, button");
    if (!control || control.ariaDisabled === "true") return;
    flush();
    if (!isExpanded()) return;
    props.onClose("action-press", event);
    flush();
    if (!isExpanded() && card?.contains(document.activeElement)) props.nextFocus().focus();
  };

  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(open, { reason, event, cancel }) => {
        if (open || reason === "imperative") return;
        cancel();
        const isOnDot = event?.target instanceof Node && props.dot.contains(event.target);
        if (!isExpanded() || !event || (isOnDot && reason !== "escape-key")) return;
        props.onClose(reason, event);
      }}
    >
      <Popover.Content
        ref={card}
        class="culmen-coachmark__card"
        anchor={props.anchor}
        side={props.side}
        initialFocus={() => dismiss}
        finalFocus={() => props.nextFocus()}
      >
        <Popover.Title>{props.title}</Popover.Title>
        <Popover.Description>{props.description}</Popover.Description>
        <CardFooter
          actions={props.actions}
          onClose={props.onClose}
          onAction={act}
          dismiss={(element) => {
            dismiss = element;
          }}
        />
      </Popover.Content>
    </Popover.Root>
  );
}
