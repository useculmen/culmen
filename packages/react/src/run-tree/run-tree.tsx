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
import { createContext, memo, use, useMemo, useState } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { sameProps } from "../use-kept.ts";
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

const Shown = createContext<{ runs: readonly RunRow[]; expanded: ReadonlySet<string> }>({
  runs: [],
  expanded: new Set(),
});

function Rows({ runs }: { runs: readonly RunRow[] }) {
  const { expanded } = use(Shown);
  return (
    <>
      {runs.map((run) => (
        <Row key={run.id} run={run} isOpen={expanded.has(run.id)} />
      ))}
    </>
  );
}

function RowView({ run, isOpen }: { run: RunRow; isOpen: boolean }) {
  const { t: status } = useMessages(agentStatusMessages);
  const { t } = useMessages(runTreeMessages);
  const isBranch = isRunBranch(run);
  const waiting = isOpen ? waitingOwn(run) : waitingIn(run);
  return (
    <Item value={run.id} branch={isBranch}>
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
          <Rows runs={run.children!} />
        </Group>
      )}
    </Item>
  );
}

const Row = memo(RowView, sameProps);

const ShownRows = () => <Rows runs={use(Shown).runs} />;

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
    <Shown value={{ runs: items, expanded: new Set(expanded) }}>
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
        <ShownRows />
      </Root>
    </Shown>
  );
}
