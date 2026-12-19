import { merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tool-call";
import { useLocale } from "../locale/locale.tsx";

type ToolCallSpecProps = SpecProps<typeof spec>;

export type ToolCallStateName = NonNullable<ToolCallSpecProps["state"]>;

export interface ToolCallProps
  extends
    ToolCallSpecProps,
    Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, keyof ToolCallSpecProps | "children"> {
  tool: string;
  statusLabel?: string;
  children?: JSX.Element;
}

export function ToolCall(props: ToolCallProps) {
  const { t } = useLocale();
  const merged = merge({ state: "running" } as const, props);
  const rest = omit(merged, "state", "tool", "statusLabel", "class", "children");
  return (
    <details {...rest} class={["culmen-tool-call", merged.class]} data-state={merged.state}>
      <summary class="culmen-tool-call__summary">
        <span class="culmen-tool-call__tool">{merged.tool}</span>
        <span class="culmen-tool-call__status" role="status">
          {merged.statusLabel ?? t(`toolCall.${merged.state}`)}
        </span>
      </summary>
      <Show when={merged.children !== undefined}>
        <div class="culmen-tool-call__body">{merged.children}</div>
      </Show>
    </details>
  );
}
