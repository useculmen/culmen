"use client";

import { agentStatusIcons, agentStatusMessages } from "@culmen/core";
import { useMemo } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import type { AgentStatusProps } from "./types.ts";

export function AgentStatus({ status = "idle", label, className, ref, ...rest }: AgentStatusProps) {
  const { t } = useMessages(agentStatusMessages);
  const own = useSpeaker<HTMLSpanElement>(({ textContent }) => ({
    topic: `agent-status:${textContent}`,
    level: ["waiting", "done", "failed"].includes(status) ? "brief" : "full",
  }));
  const attach = useMemo(() => mergeRefs(own, ref), [own, ref]);
  return (
    <span
      {...rest}
      ref={attach}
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
