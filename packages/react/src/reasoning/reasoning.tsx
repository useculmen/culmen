"use client";

import { reasoningLabel, reasoningMessages } from "@culmen/core";
import { classes } from "../classes.ts";
import { useDisclosure } from "../disclosure.ts";
import { useMessages } from "../locale/locale.tsx";
import type { ReasoningProps } from "./types.ts";

export function Reasoning({
  streaming = false,
  duration,
  label,
  open,
  defaultOpen,
  onOpenChange,
  onToggle,
  className,
  children,
  ...rest
}: ReasoningProps) {
  const { t } = useMessages(reasoningMessages);
  const disclosure = useDisclosure({ open, defaultOpen, onOpenChange, onToggle });
  return (
    <details
      {...rest}
      {...disclosure.details}
      className={classes("culmen-reasoning", className)}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
    >
      <summary {...disclosure.summary} className="culmen-reasoning__summary">
        {label ?? reasoningLabel(streaming, duration, t)}
      </summary>
      <div className="culmen-reasoning__content">{children}</div>
    </details>
  );
}
