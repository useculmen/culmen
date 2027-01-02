import {
  createEffect,
  createMemo,
  createSignal,
  For,
  omit,
  Show,
  untrack,
  type Accessor,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  groupedToolCallMessages,
  keepEqual,
  keepEqualItems,
  summarizeToolCalls,
  toolCallIcons,
  type ChangeDetails,
  type GroupedToolCall,
  type ToolCallGroupSummary,
} from "@culmen/core";
import { changeFrom } from "../change.ts";
import { GroupSpeaks } from "../group-speaks.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface ToolCallGroupProps<T extends GroupedToolCall = GroupedToolCall> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  calls: readonly T[];
  duration?: number | undefined;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  children: (call: Accessor<T>) => JSX.Element;
}

interface CallProps {
  status: GroupedToolCall["status"];
  calls: readonly GroupedToolCall[];
  open: boolean;
  children: JSX.Element;
}

const isInUse = (element: Element) =>
  element.contains(document.activeElement) || element.querySelector("details[open]") !== null;

function Call(props: CallProps) {
  let element!: HTMLDivElement;
  const place = createMemo<"open" | "kept" | "folded">((before) => {
    if (props.open) return "open";
    if (props.calls.length === 1 || props.status === "waiting") return "kept";
    return before === "kept" && isInUse(element) ? "kept" : "folded";
  });
  return (
    <div class="culmen-tool-call-group__call" ref={element} hidden={place() === "folded"}>
      {props.children}
    </div>
  );
}

export function ToolCallGroup<T extends GroupedToolCall>(props: ToolCallGroupProps<T>) {
  const { locale, t } = useMessages(groupedToolCallMessages);
  const rest = omit(
    props,
    "calls",
    "duration",
    "open",
    "defaultOpen",
    "onOpenChange",
    "class",
    "children",
    "ref",
  );
  const [opened, setOpened] = createSignal(untrack(() => props.defaultOpen ?? false));
  const open = () => props.open ?? opened();
  const calls = createMemo<readonly T[]>((before) => keepEqualItems(before, props.calls));
  const isGroup = createMemo(() => calls().length > 1);
  const summary = createMemo<ToolCallGroupSummary>((before) =>
    keepEqual(
      before,
      summarizeToolCalls(calls(), { duration: props.duration, locale: locale(), t }),
    ),
  );
  const toggle = (event: MouseEvent) => {
    const next = !open();
    const details = changeFrom("trigger-press", event);
    props.onOpenChange?.(next, details);
    if (!details.canceled) setOpened(next);
  };
  let root!: HTMLDivElement;
  const progress = {};
  createEffect(
    () => ({ summary: summary(), isGroup: isGroup() }),
    (now, before) => {
      if (!before || !now.isGroup) return;
      const { problems, spoken } = now.summary;
      if (problems > before.summary.problems)
        announce(spoken.problems, { from: root, topic: root, level: "brief" });
      if (spoken.progress !== "" && spoken.progress !== before.summary.spoken.progress)
        announce(spoken.progress, { from: root, topic: progress, level: "full" });
    },
  );
  return (
    <div
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-tool-call-group", props.class]}
      data-status={summary().status}
    >
      <Show when={isGroup()}>
        <button
          class="culmen-tool-call-group__line"
          type="button"
          aria-expanded={open() ? "true" : "false"}
          onKeyDown={ignoreHeldEnter}
          onClick={toggle}
        >
          <Icon
            class="culmen-tool-call-group__icon"
            icon={toolCallIcons[summary().status]}
            size="sm"
            decorative
          />
          <span class="culmen-tool-call-group__label">{summary().label}</span>
          <Show when={summary().activity}>
            {(activity) => <span class="culmen-tool-call-group__activity">{activity()}</span>}
          </Show>
          <For each={summary().outcomes} keyed={(outcome) => outcome.status}>
            {(outcome) => (
              <span class="culmen-tool-call-group__outcome" data-status={outcome().status}>
                {outcome().label}
              </span>
            )}
          </For>
          <Show when={summary().status === "done"}>
            <span class="culmen-tool-call-group__done">{t("toolCall.done")}</span>
          </Show>
        </button>
      </Show>
      <GroupSpeaks value={isGroup}>
        <For each={calls()} keyed={(call) => call.id}>
          {(call) => (
            <Call status={call().status} calls={calls()} open={open()}>
              {props.children(call)}
            </Call>
          )}
        </For>
      </GroupSpeaks>
    </div>
  );
}
