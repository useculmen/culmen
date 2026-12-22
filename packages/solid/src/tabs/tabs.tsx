import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import {
  Tabs as UiTabs,
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
} from "@ui-sdk/solid/tabs";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tabs";
import { attributeChanges } from "../change.ts";

type TabsSpecProps = SpecProps<typeof spec>;

type Classed<P> = Omit<P, "class"> & { class?: string };

export type TabsOrientation = NonNullable<TabsSpecProps["orientation"]>;
export type TabsActivation = NonNullable<TabsSpecProps["activation"]>;

export type TabsRootProps = Classed<Omit<ComponentProps<typeof UiTabs>, keyof TabsSpecProps>> &
  TabsSpecProps;
export type TabsListProps = Classed<ComponentProps<typeof UiTabsList>> & {
  "aria-label": string;
};
export type TabsTabProps = Classed<ComponentProps<typeof UiTabsTab>>;
export type TabsPanelProps = Classed<ComponentProps<typeof UiTabsPanel>>;

function Root(props: TabsRootProps) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class");
  return <UiTabs {...rest} class={["culmen-tabs", props.class]} />;
}

function List(props: TabsListProps) {
  const rest = omit(props, "class");
  return <UiTabsList {...rest} class={["culmen-tabs__list", props.class]} />;
}

function Tab(props: TabsTabProps) {
  const rest = omit(props, "class");
  return <UiTabsTab {...rest} class={["culmen-tabs__tab", props.class]} />;
}

function Panel(props: TabsPanelProps) {
  const rest = omit(props, "class");
  return <UiTabsPanel {...rest} class={["culmen-tabs__panel", props.class]} />;
}

export const Tabs = { Root, List, Tab, Panel };
