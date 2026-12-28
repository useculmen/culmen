"use client";

import {
  createOrgChart,
  createPeopleFinder,
  firstOpenManagers,
  orgChartMessages,
  type OrgItem,
  type OrgPerson,
} from "@culmen/core";
import { attributed, createOrgChartView } from "@culmen/core/controls";
import {
  createTreeController,
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
  type TreeItemData,
} from "@ui-sdk/react/tree";
import {
  createContext,
  memo,
  use,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Avatar } from "../avatar/index.ts";
import { classes } from "../classes.ts";
import { Combobox } from "../combobox/combobox.tsx";
import { useMessages } from "../locale/locale.tsx";
import { sameProps, useKept, useKeptCallback } from "../use-kept.ts";
import type { OrgChartProps } from "./types.ts";

type RenderPerson = ((person: OrgPerson) => ReactNode) | undefined;

function PersonView({ item, renderPerson }: { item: OrgItem; renderPerson: RenderPerson }) {
  const { t } = useMessages(orgChartMessages);
  const { person, children: reports } = item;
  return (
    <TreeItem
      className="culmen-org-chart__person"
      value={item.value}
      branch={reports !== undefined}
      data-person={item.value}
    >
      <TreeItemLabel className="culmen-org-chart__card">
        {renderPerson?.(person) ?? (
          <>
            <Avatar name={person.name} src={person.src} aria-hidden="true" />
            <span className="culmen-org-chart__text">
              <span className="culmen-org-chart__name">{person.name}</span>
              {person.title && <span className="culmen-org-chart__title">{person.title}</span>}
            </span>
          </>
        )}
        {reports && (
          <>
            <span className="culmen-org-chart__count">
              {t("orgChart.reports", { count: reports.length })}
            </span>
            <TreeItemIndicator className="culmen-org-chart__toggle">
              {reports.length}
            </TreeItemIndicator>
          </>
        )}
      </TreeItemLabel>
      {reports && (
        <TreeGroup
          className="culmen-org-chart__group"
          data-stacked={item.isStacked ? "" : undefined}
        >
          <People items={reports} renderPerson={renderPerson} />
        </TreeGroup>
      )}
    </TreeItem>
  );
}

const Person = memo(PersonView, sameProps);

interface PeopleProps {
  items: readonly OrgItem[];
  renderPerson: RenderPerson;
}

function People({ items, renderPerson }: PeopleProps) {
  return (
    <>
      {items.map((item) => (
        <Person key={item.value} item={item} renderPerson={renderPerson} />
      ))}
    </>
  );
}

const treeItem = ({ value, label, children }: OrgItem): TreeItemData => ({
  value,
  label,
  ...(children && { children: children.map(treeItem) }),
});

const Given = createContext<PeopleProps>({ items: [], renderPerson: undefined });

const GivenPeople = () => <People {...use(Given)} />;

const givenPeople = <GivenPeople />;

const KeptTree = memo(Tree, sameProps) as typeof Tree;

export function OrgChart<T extends OrgPerson = OrgPerson>({
  searchable = true,
  people: given,
  value: givenValue,
  defaultValue = null,
  onValueChange,
  expanded: givenExpanded,
  defaultExpanded,
  onExpandedChange,
  renderPerson,
  className,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...rest
}: OrgChartProps<T>) {
  const { t } = useMessages(orgChartMessages);
  const people = useKept(given);
  const chart = useMemo(() => createOrgChart(people), [people]);
  const treeItems = useMemo(() => chart.items.map(treeItem), [chart]);
  const finder = useMemo(() => createPeopleFinder(people), [people]);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = givenValue === undefined ? ownValue : givenValue;
  const isEmpty = chart.items.length === 0;
  const [firstValue, setFirstValue] = useState(value);
  if (isEmpty && firstValue !== value) setFirstValue(value);
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const expanded = givenExpanded ?? ownExpanded ?? firstOpenManagers(chart, firstValue);
  const [controller] = useState(() => createTreeController());
  const [view] = useState(() => createOrgChartView(controller));
  const element = useRef<HTMLDivElement>(null);
  const current = useEffectEvent(() => ({ chart, value }));
  useEffect(
    () =>
      isEmpty ? undefined : view.watch(element.current!, current().value, () => current().chart),
    [view, isEmpty],
  );

  const shown = useRef(givenValue);
  useEffect(() => {
    if (shown.current !== undefined && shown.current !== givenValue && givenValue != null)
      view.show(givenValue, current().chart);
    shown.current = givenValue;
  }, [view, givenValue]);

  const changeValue = useKeptCallback(
    attributed((next: string | null, details) => {
      onValueChange?.(next, details);
      if (!details.canceled) setOwnValue(next);
    }),
  );
  const changeExpanded = useKeptCallback(
    attributed((next: string[], details) => {
      view.keepPlace(details);
      onExpandedChange?.(next, details);
      if (!details.canceled) setOwnExpanded(next);
    }),
  );

  return (
    <div {...rest} className={classes("culmen-org-chart", className)}>
      {isEmpty ? (
        <p className="culmen-org-chart__empty">{t("orgChart.empty")}</p>
      ) : (
        <>
          {searchable && (
            <Combobox
              className="culmen-org-chart__find"
              label={t("orgChart.find")}
              {...finder}
              value={null}
              onValueChange={(id, { event }) => {
                if (id !== null) view.find(id, event);
              }}
            />
          )}
          <div className="culmen-org-chart__view" ref={element}>
            <Given value={{ items: chart.items, renderPerson: renderPerson as RenderPerson }}>
              <KeptTree
                className="culmen-org-chart__tree"
                aria-label={labelledBy ? undefined : (label ?? t("orgChart.label"))}
                aria-labelledby={labelledBy}
                controller={controller}
                items={treeItems}
                expandOnPress={false}
                value={value}
                onValueChange={changeValue}
                expanded={expanded}
                onExpandedChange={changeExpanded}
              >
                {givenPeople}
              </KeptTree>
            </Given>
          </div>
        </>
      )}
    </div>
  );
}
