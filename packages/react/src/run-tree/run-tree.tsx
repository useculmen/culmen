"use client";

import {
  agentStatusIcons,
  agentStatusMessages,
  isRunBranch,
  runBranches,
  runTreeMessages,
  waitingIn,
  waitingOwn,
  type RunRow,
} from "@culmen/core";
import { useMemo, useState } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Group, Indicator, Item, Label, Root } from "../tree/tree.tsx";
import type { TreeItemData } from "../tree/types.ts";
import type { RunTreeProps } from "./types.ts";

const treeItems = (runs: readonly RunRow[]): TreeItemData[] =>
  runs.map((run) => ({
    value: run.id,
    label: run.title,
    ...(isRunBranch(run) ? { children: treeItems(run.children!) } : {}),
  }));

function Rows({ runs, expanded }: { runs: readonly RunRow[]; expanded: ReadonlySet<string> }) {
  const { t: status } = useMessages(agentStatusMessages);
  const { t } = useMessages(runTreeMessages);
  return runs.map((run) => {
    const isBranch = isRunBranch(run);
    const waiting = expanded.has(run.id) ? waitingOwn(run) : waitingIn(run);
    return (
      <Item key={run.id} value={run.id} branch={isBranch}>
        <Label>
          {isBranch && <Indicator />}
          <span className="culmen-run-tree__run" data-status={run.status}>
            <Icon
              className="culmen-run-tree__icon"
              icon={agentStatusIcons[run.status]}
              size="sm"
              decorative
            />
            <span className="culmen-run-tree__text">
              <span className="culmen-run-tree__title">{run.title}</span>
              {run.agent && <span className="culmen-run-tree__agent">{run.agent}</span>}
            </span>
            <span className="culmen-run-tree__status">{status(`agentStatus.${run.status}`)}</span>
            {waiting > 0 && (
              <span className="culmen-run-tree__waiting">
                {t("runTree.waiting", { count: waiting })}
              </span>
            )}
          </span>
        </Label>
        {isBranch && (
          <Group>
            <Rows runs={run.children!} expanded={expanded} />
          </Group>
        )}
      </Item>
    );
  });
}

export function RunTree({
  items,
  expanded: givenExpanded,
  defaultExpanded,
  onExpandedChange,
  onValueChange,
  className,
  ...rest
}: RunTreeProps) {
  const { t } = useMessages(runTreeMessages);
  const entries = useMemo(() => treeItems(items), [items]);
  const branches = useMemo(() => runBranches(items), [items]);
  const [closed, setClosed] = useState<readonly string[]>(() =>
    defaultExpanded ? branches.filter((id) => !defaultExpanded.includes(id)) : [],
  );
  const expanded = givenExpanded ?? branches.filter((id) => !closed.includes(id));
  return (
    <Root
      aria-label={t("runTree.label")}
      {...rest}
      className={classes("culmen-run-tree", className)}
      items={entries}
      expanded={expanded}
      expandOnPress={false}
      onValueChange={(next, details) => onValueChange?.(next, details)}
      onExpandedChange={(next, details) => {
        onExpandedChange?.(next, details);
        if (!details.canceled) setClosed(branches.filter((id) => !next.includes(id)));
      }}
    >
      <Rows runs={items} expanded={new Set(expanded)} />
    </Root>
  );
}
