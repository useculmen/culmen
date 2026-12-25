"use client";

import { coachmarkMessages } from "@culmen/core";
import { createPopoverController } from "@ui-sdk/react/popover";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Popover } from "../popover/index.ts";
import { present } from "../present.ts";
import type { CoachmarkCardProps } from "./types.ts";

export function CoachmarkCard({
  anchor,
  dot,
  open,
  title,
  description,
  actions,
  side,
  nextFocus,
  onClose,
}: CoachmarkCardProps) {
  const { t } = useMessages(coachmarkMessages);
  const [controller] = useState(() => createPopoverController());
  const card = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const hasActions = present(actions);

  useLayoutEffect(() => {
    if (open) void controller.open();
    else controller.close();
  }, [open, controller]);

  const isExpanded = () => dot.ariaExpanded === "true";

  const act = (event: MouseEvent) => {
    const control = (event.target as Element).closest("a, button");
    if (!control || control.ariaDisabled === "true") return;
    flushSync(() => {});
    if (!isExpanded()) return;
    flushSync(() => onClose("action-press", event.nativeEvent));
    if (!isExpanded() && card.current?.contains(document.activeElement)) nextFocus()?.focus();
  };

  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(isOpening, { reason, event, cancel }) => {
        if (isOpening || reason === "imperative") return;
        cancel();
        const isOnDot = event?.target instanceof Node && dot.contains(event.target);
        if (!isExpanded() || !event || (isOnDot && reason !== "escape-key")) return;
        onClose(reason, event);
      }}
    >
      <Popover.Content
        ref={card}
        className="culmen-coachmark__card"
        anchor={anchor}
        side={side}
        initialFocus={() => dismiss.current}
        finalFocus={() => nextFocus()}
      >
        <Popover.Title>{title}</Popover.Title>
        <Popover.Description>{description}</Popover.Description>
        <div className="culmen-coachmark__footer" onKeyDown={ignoreHeldEnter}>
          <Button
            ref={dismiss}
            size="sm"
            variant={hasActions ? "ghost" : "solid"}
            onClick={(event) => onClose("close-press", event.nativeEvent)}
          >
            {t("coachmark.dismiss")}
          </Button>
          {hasActions && (
            <div className="culmen-coachmark__actions" onClick={act}>
              {actions}
            </div>
          )}
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}
