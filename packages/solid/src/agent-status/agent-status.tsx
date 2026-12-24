import { merge, omit, onSettled, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announceChanges,
  agentStatusMessages,
  agentStatusIcons,
  type SpecProps,
} from "@culmen/core";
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
  let root!: HTMLSpanElement;
  onSettled(() =>
    announceChanges(root, () => {
      const status = untrack(() => merged.status);
      return {
        topic: `agent-status:${root.textContent}`,
        level: ["waiting", "done", "failed"].includes(status) ? "brief" : "full",
      };
    }),
  );
  return (
    <span
      {...rest}
      ref={[merged.ref, (element) => (root = element)]}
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
