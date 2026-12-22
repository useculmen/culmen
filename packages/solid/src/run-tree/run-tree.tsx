import { createMemo, createSignal, For, omit, Show, untrack } from "solid-js";
import {
  agentStatusMessages,
  isRunBranch,
  runBranches,
  runTreeMessages,
  waitingIn,
  waitingOwn,
  type AgentStatusState,
  type ChangeDetails,
  type RunRow,
} from "@culmen/core";
import {
  circleIcon,
  errorIcon,
  loadingIcon,
  pauseIcon,
  pendingIcon,
  stopIcon,
  successIcon,
  type IconSource,
} from "@culmen/icons";
import { attributed } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Tree, type TreeItemData, type TreeRootProps } from "../tree/tree.tsx";

export interface RunTreeProps extends Omit<
  TreeRootProps,
  | "activation"
  | "checkable"
  | "checked"
  | "checkStrategy"
  | "children"
  | "defaultChecked"
  | "expandOnPress"
  | "items"
  | "loadChildren"
  | "mode"
  | "onCheckedChange"
  | "onExpandedChange"
  | "onValueChange"
  | "paths"
  | "renderLabel"
> {
  items: readonly RunRow[];
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

const stateIcons: Record<AgentStatusState, IconSource> = {
  idle: circleIcon,
  working: loadingIcon,
  waiting: pendingIcon,
  done: successIcon,
  error: errorIcon,
  paused: pauseIcon,
  canceled: stopIcon,
};

const treeItems = (runs: readonly RunRow[]): TreeItemData[] =>
  runs.map((run) => ({
    value: run.id,
    label: run.title,
    ...(isRunBranch(run) ? { children: treeItems(run.children!) } : {}),
  }));

function Rows(props: { runs: readonly RunRow[]; expanded: ReadonlySet<string> }) {
  const { t: status } = useMessages(agentStatusMessages);
  const { t } = useMessages(runTreeMessages);
  return (
    <For each={props.runs} keyed={(run) => run.id}>
      {(run) => {
        const waiting = () => (props.expanded.has(run().id) ? waitingOwn(run()) : waitingIn(run()));
        return (
          <Tree.Item value={run().id} branch={isRunBranch(run())}>
            <Tree.Label>
              <Show when={isRunBranch(run())}>
                <Tree.Indicator />
              </Show>
              <span class="culmen-run-tree__run" data-state={run().state}>
                <Icon
                  class="culmen-run-tree__icon"
                  icon={stateIcons[run().state]}
                  size="sm"
                  decorative
                />
                <span class="culmen-run-tree__text">
                  <span class="culmen-run-tree__title">{run().title}</span>
                  <Show when={run().agent}>
                    <span class="culmen-run-tree__agent">{run().agent}</span>
                  </Show>
                </span>
                <span class="culmen-run-tree__state">{status(`agentStatus.${run().state}`)}</span>
                <Show when={waiting() > 0}>
                  <span class="culmen-run-tree__waiting">
                    {t("runTree.waiting", { count: waiting() })}
                  </span>
                </Show>
              </span>
            </Tree.Label>
            <Show when={isRunBranch(run())}>
              <Tree.Group>
                <Rows runs={run().children!} expanded={props.expanded} />
              </Tree.Group>
            </Show>
          </Tree.Item>
        );
      }}
    </For>
  );
}

export function RunTree(props: RunTreeProps) {
  const { t } = useMessages(runTreeMessages);
  const rest = omit(
    props,
    "items",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "onValueChange",
    "class",
  );
  const items = createMemo(() => treeItems(props.items));
  const branches = createMemo(() => runBranches(props.items));
  const [closed, setClosed] = createSignal<readonly string[]>(
    untrack(() => {
      const open = props.defaultExpanded;
      return open ? branches().filter((id) => !open.includes(id)) : [];
    }),
  );
  const expanded = createMemo(
    () => props.expanded ?? branches().filter((id) => !closed().includes(id)),
  );
  const expandedIds = createMemo(() => new Set(expanded()));
  const expand = (next: string[], details: ChangeDetails) => {
    props.onExpandedChange?.(next, details);
    if (!details.canceled) setClosed(branches().filter((id) => !next.includes(id)));
  };
  return (
    <Tree.Root
      aria-label={t("runTree.label")}
      {...rest}
      class={props.class === undefined ? "culmen-run-tree" : `culmen-run-tree ${props.class}`}
      items={items()}
      expanded={expanded()}
      expandOnPress={false}
      onExpandedChange={attributed(expand)}
      onValueChange={attributed((next: string | null, details) =>
        props.onValueChange?.(next, details),
      )}
    >
      <Rows runs={props.items} expanded={expandedIds()} />
    </Tree.Root>
  );
}
