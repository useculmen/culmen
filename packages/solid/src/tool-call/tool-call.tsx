import { children, merge, omit, onSettled, Show, untrack, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announceChanges, toolCallMessages, toolCallIcons, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tool-call";
import { createDisclosure, disclosureKeys, type DisclosureProps } from "../disclosure.ts";
import { GroupSpeaks } from "../group-speaks.ts";
import { exactText } from "../hidden-text.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type ToolCallSpecProps = SpecProps<typeof spec>;

export type ToolCallStatusName = NonNullable<ToolCallSpecProps["status"]>;

export interface ToolCallProps
  extends
    ToolCallSpecProps,
    DisclosureProps,
    Omit<
      JSX.DetailsHtmlAttributes<HTMLDetailsElement>,
      keyof ToolCallSpecProps | keyof DisclosureProps | "children"
    > {
  tool: string;
  statusLabel?: string;
  children?: JSX.Element;
}

export function ToolCall(props: ToolCallProps) {
  const { t } = useMessages(toolCallMessages);
  const merged = merge({ status: "running" } as const, props);
  const rest = omit(
    merged,
    "status",
    "tool",
    "statusLabel",
    "class",
    "children",
    ...disclosureKeys,
  );
  const disclosure = createDisclosure(merged);
  const body = children(() => merged.children);
  const groupSpeaks = useContext(GroupSpeaks);
  const isSpoken = () => merged.status === "waiting" || !groupSpeaks();
  let status!: HTMLSpanElement;
  onSettled(() =>
    announceChanges(
      status,
      () => ({
        level: ["waiting", "failed", "denied"].includes(untrack(() => merged.status))
          ? "brief"
          : "full",
      }),
      () => untrack(() => (isSpoken() ? `${merged.tool}: ${status.textContent}` : "")),
    ),
  );
  return (
    <details
      {...rest}
      class={["culmen-tool-call", merged.class]}
      data-status={merged.status}
      data-quiet={merged.status === "done" && merged.statusLabel === undefined ? "" : undefined}
      open={disclosure.open()}
      onToggle={disclosure.onToggle}
    >
      <summary onClick={disclosure.onPress} class="culmen-tool-call__summary">
        <span class="culmen-tool-call__tool">{exactText(() => merged.tool)}</span>
        <Icon
          class="culmen-tool-call__icon"
          icon={toolCallIcons[merged.status]}
          size="sm"
          decorative
        />
        <span class="culmen-tool-call__status" role="status" ref={status}>
          {merged.statusLabel ?? t(`toolCall.${merged.status}`)}
        </span>
      </summary>
      <Show when={body() !== undefined}>
        <div class="culmen-tool-call__body">{body()}</div>
      </Show>
    </details>
  );
}
