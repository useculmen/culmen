import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { agentStatusMessages, agentStatusIcons, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/agent-status";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type AgentStatusSpecProps = SpecProps<typeof spec>;

export interface AgentStatusProps
  extends
    AgentStatusSpecProps,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof AgentStatusSpecProps | "children"> {
  label?: string;
}

export function AgentStatus(props: AgentStatusProps) {
  const { t } = useMessages(agentStatusMessages);
  const merged = merge({ status: "idle" } as const, props);
  const rest = omit(merged, "status", "label", "class");
  return (
    <span
      {...rest}
      class={["culmen-agent-status", merged.class]}
      role="status"
      data-status={merged.status}
    >
      <Icon
        class="culmen-agent-status__icon"
        icon={agentStatusIcons[merged.status]}
        size="sm"
        decorative
      />
      <span class="culmen-agent-status__label">
        {merged.label ?? t(`agentStatus.${merged.status}`)}
      </span>
    </span>
  );
}
