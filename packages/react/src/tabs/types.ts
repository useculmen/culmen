import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tabs";
import type { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { ComponentProps, ReactNode } from "react";
import type { Classed } from "../classes.ts";

type TabsSpecProps = SpecProps<typeof spec>;

export type TabsOrientation = NonNullable<TabsSpecProps["orientation"]>;
export type TabsActivation = NonNullable<TabsSpecProps["activation"]>;

export type TabsRootProps = TabsSpecProps &
  Classed<Omit<ComponentProps<typeof Tabs>, keyof TabsSpecProps>>;

export type TabsListProps = Classed<ComponentProps<typeof TabsList>> & { "aria-label": string };

export type TabsTabProps = Classed<ComponentProps<typeof TabsTab>>;

export type TabsPanelProps = Classed<ComponentProps<typeof TabsPanel>>;

export interface TabsItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps extends Omit<TabsRootProps, "children"> {
  label: string;
  items: readonly TabsItem[];
}
