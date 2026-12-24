"use client";

import { toolCallIcons, toolCallMessages } from "@culmen/core";
import { use } from "react";
import { classes } from "../classes.ts";
import { useDisclosure } from "../disclosure.ts";
import { GroupSpeaks } from "../group-speaks.ts";
import { ExactText } from "../hidden-text.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import type { ToolCallProps } from "./types.ts";

export function ToolCall({
  tool,
  status = "running",
  statusLabel,
  open,
  defaultOpen,
  onOpenChange,
  onToggle,
  className,
  children,
  ...rest
}: ToolCallProps) {
  const { t } = useMessages(toolCallMessages);
  const disclosure = useDisclosure({ open, defaultOpen, onOpenChange, onToggle });
  const groupSpeaks = use(GroupSpeaks);
  const isSpoken = status === "waiting" || !groupSpeaks;
  const speaker = useSpeaker<HTMLSpanElement>(
    () => ({ level: ["waiting", "failed", "denied"].includes(status) ? "brief" : "full" }),
    ({ textContent }) => (isSpoken ? `${tool}: ${textContent}` : ""),
  );
  return (
    <details
      {...rest}
      {...disclosure.details}
      className={classes("culmen-tool-call", className)}
      data-status={status}
      data-quiet={status === "done" && statusLabel === undefined ? "" : undefined}
    >
      <summary {...disclosure.summary} className="culmen-tool-call__summary">
        <span className="culmen-tool-call__tool">
          <ExactText text={tool} />
        </span>
        <Icon
          className="culmen-tool-call__icon"
          icon={toolCallIcons[status]}
          size="sm"
          decorative
        />
        <span className="culmen-tool-call__status" role="status" ref={speaker}>
          {statusLabel ?? t(`toolCall.${status}`)}
        </span>
      </summary>
      {children !== undefined && <div className="culmen-tool-call__body">{children}</div>}
    </details>
  );
}
