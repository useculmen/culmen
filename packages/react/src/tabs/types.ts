import type { ChangeDetails, SpecProps } from "@culmen/core";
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

export type TabsTabProps = Classed<Omit<ComponentProps<typeof TabsTab>, "children" | "onClose">> & {
  children?: ReactNode;
  onClose?: ((details: ChangeDetails) => void) | undefined;
};

export type TabsPanelProps = Classed<ComponentProps<typeof TabsPanel>>;

export interface TabsItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
  closable?: boolean;
}

export interface TabsProps extends Omit<TabsRootProps, "children"> {
  label: string;
  items: readonly TabsItem[];
  onItemClose?: (value: string, details: ChangeDetails) => void;
}
