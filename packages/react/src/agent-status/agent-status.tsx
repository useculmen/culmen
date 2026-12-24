"use client";

import { agentStatusIcons, agentStatusMessages } from "@culmen/core";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { AgentStatusProps } from "./types.ts";

export function AgentStatus({ status = "idle", label, className, ...rest }: AgentStatusProps) {
  const { t } = useMessages(agentStatusMessages);
  return (
    <span
      {...rest}
      className={classes("culmen-agent-status", className)}
      role="status"
      data-status={status}
    >
      <Icon
        className="culmen-agent-status__icon"
        icon={agentStatusIcons[status]}
        size="sm"
        decorative
      />
      <span className="culmen-agent-status__label">{label ?? t(`agentStatus.${status}`)}</span>
    </span>
  );
}
