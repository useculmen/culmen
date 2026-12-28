import { createEffect, createMemo, createSignal, For, merge, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  createTreeController,
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@ui-sdk/solid/tree";
import {
  createOrgChart,
  createPeopleFinder,
  firstOpenManagers,
  keepEqual,
  orgChartMessages,
  type ChangeDetails,
  type OrgItem,
  type OrgPerson,
  type SpecProps,
} from "@culmen/core";
import { createOrgChartView } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/org-chart";
import { Avatar } from "../avatar/avatar.tsx";
import { attributed } from "../change.ts";
import { Combobox } from "../combobox/combobox.tsx";
import { useMessages } from "../locale/locale.tsx";

export type { OrgPerson } from "@culmen/core";

type OrgChartSpecProps = SpecProps<typeof spec>;

export interface OrgChartProps<T extends OrgPerson = OrgPerson>
  extends
    OrgChartSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof OrgChartSpecProps | "children" | "class"> {
  class?: string;
  people: readonly T[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
  renderPerson?: (person: T) => JSX.Element;
}

function Rows<T extends OrgPerson>(props: {
  items: readonly OrgItem<T>[];
  renderPerson: ((person: T) => JSX.Element) | undefined;
}) {
  const { t } = useMessages(orgChartMessages);
  return (
    <For each={props.items} keyed={(item) => item.value}>
      {(item) => (
        <TreeItem
          class="culmen-org-chart__person"
          value={item().value}
          branch={item().children !== undefined}
          data-person={item().value}
        >
          <TreeItemLabel class="culmen-org-chart__card">
            {props.renderPerson?.(item().person) ?? (
              <>
                <Avatar name={item().person.name} src={item().person.src} aria-hidden="true" />
                <span class="culmen-org-chart__text">
                  <span class="culmen-org-chart__name">{item().person.name}</span>
                  <Show when={item().person.title}>
                    <span class="culmen-org-chart__title">{item().person.title}</span>
                  </Show>
                </span>
              </>
            )}
            <Show when={item().children}>
              {(reports) => (
                <>
                  <span class="culmen-org-chart__count">
                    {t("orgChart.reports", { count: reports().length })}
                  </span>
                  <TreeItemIndicator class="culmen-org-chart__toggle">
                    {reports().length}
                  </TreeItemIndicator>
                </>
              )}
            </Show>
          </TreeItemLabel>
          <Show when={item().children}>
            {(reports) => (
              <TreeGroup
                class="culmen-org-chart__group"
                data-stacked={item().isStacked ? "" : undefined}
              >
                <Rows items={reports()} renderPerson={props.renderPerson} />
              </TreeGroup>
            )}
          </Show>
        </TreeItem>
      )}
    </For>
  );
}

export function OrgChart<T extends OrgPerson = OrgPerson>(props: OrgChartProps<T>) {
  const { t } = useMessages(orgChartMessages);
  const merged = merge({ searchable: true } as const, props);
  const rest = omit(
    merged,
    "searchable",
    "people",
    "value",
    "defaultValue",
    "onValueChange",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "renderPerson",
    "class",
    "aria-label",
    "aria-labelledby",
  );
  const people = createMemo<readonly T[]>((last) => keepEqual(last, merged.people));
  const chart = createMemo(() => createOrgChart(people()));
  const finder = createMemo(() => createPeopleFinder(people()));
  const controller = createTreeController();
  const view = createOrgChartView(controller);
  const [element, setElement] = createSignal<HTMLElement>();
  const [ownValue, setOwnValue] = createSignal(untrack(() => merged.defaultValue ?? null));
  const value = () => (merged.value === undefined ? ownValue() : merged.value);
  const firstValue = createMemo<string | null>((last) =>
    last === undefined || chart().items.length === 0 ? value() : last,
  );
  const [ownExpanded, setOwnExpanded] = createSignal(untrack(() => merged.defaultExpanded));
  const expanded = createMemo(
    () => merged.expanded ?? ownExpanded() ?? firstOpenManagers(chart(), firstValue()),
  );

  createEffect(element, (shown) => shown && view.watch(shown, untrack(value), chart));
  createEffect(
    () => merged.value,
    (next, last) => {
      if (last !== undefined && next !== last && next != null) view.show(next, untrack(chart));
    },
  );

  return (
    <div {...rest} class={["culmen-org-chart", merged.class]}>
      <Show when={chart().items.length > 0} fallback={<Nobody />}>
        <Show when={merged.searchable}>
          <Combobox
            class="culmen-org-chart__find"
            label={t("orgChart.find")}
            items={finder().items}
            search={finder().search!}
            value={null}
            onValueChange={(id, { event }) => {
              if (id !== null) view.find(id, event);
            }}
          />
        </Show>
        <div class="culmen-org-chart__view" ref={setElement}>
          <Tree
            class="culmen-org-chart__tree"
            aria-label={
              merged["aria-labelledby"] ? undefined : (merged["aria-label"] ?? t("orgChart.label"))
            }
            aria-labelledby={merged["aria-labelledby"]}
            controller={controller}
            items={chart().items}
            expandOnPress={false}
            value={value()}
            onValueChange={attributed((next: string | null, details) => {
              merged.onValueChange?.(next, details);
              if (!details.canceled) setOwnValue(next);
            })}
            expanded={expanded()}
            onExpandedChange={attributed((next: string[], details) => {
              view.keepPlace(details);
              merged.onExpandedChange?.(next, details);
              if (!details.canceled) setOwnExpanded(next);
            })}
          >
            <Rows items={chart().items} renderPerson={merged.renderPerson} />
          </Tree>
        </div>
      </Show>
    </div>
  );
}

function Nobody() {
  const { t } = useMessages(orgChartMessages);
  return <p class="culmen-org-chart__empty">{t("orgChart.empty")}</p>;
}
