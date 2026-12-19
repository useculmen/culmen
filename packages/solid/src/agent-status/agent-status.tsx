import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/agent-status";
import { useLocale } from "../locale/locale.tsx";

type AgentStatusSpecProps = SpecProps<typeof spec>;

export interface AgentStatusProps
  extends
    AgentStatusSpecProps,
    Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof AgentStatusSpecProps | "children"> {
  label?: string;
}

export function AgentStatus(props: AgentStatusProps) {
  const { t } = useLocale();
  const merged = merge({ state: "idle" } as const, props);
  const rest = omit(merged, "state", "label", "class");
  return (
    <span
      {...rest}
      class={["culmen-agent-status", merged.class]}
      role="status"
      data-state={merged.state}
    >
      <span class="culmen-agent-status__dot" aria-hidden="true" />
      <span class="culmen-agent-status__label">
        {merged.label ?? t(`agentStatus.${merged.state}`)}
      </span>
    </span>
  );
}
