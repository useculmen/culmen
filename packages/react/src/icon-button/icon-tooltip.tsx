"use client";

import { Tooltip } from "../tooltip/index.ts";
import type { IconTooltipProps } from "./types.ts";

export function IconTooltip({ anchor, open, onClose, text }: IconTooltipProps) {
  return (
    <Tooltip.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Tooltip.Content anchor={anchor} aria-hidden="true">
        {text}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
