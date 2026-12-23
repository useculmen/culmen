"use client";

import { attributeChange } from "@culmen/core";
import {
  Tabs as TabsRoot,
  TabsList as TabsListPart,
  TabsPanel as TabsPanelPart,
  TabsTab as TabsTabPart,
} from "@ui-sdk/react/tabs";
import { classes } from "../classes.ts";
import type {
  TabsListProps,
  TabsPanelProps,
  TabsProps,
  TabsRootProps,
  TabsTabProps,
} from "./types.ts";

export function Root({ className, onValueChange, ...rest }: TabsRootProps) {
  return (
    <TabsRoot
      {...rest}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      className={classes("culmen-tabs", className)}
    />
  );
}

export function List({ className, ...rest }: TabsListProps) {
  return <TabsListPart {...rest} className={classes("culmen-tabs__list", className)} />;
}

export function Tab({ className, ...rest }: TabsTabProps) {
  return <TabsTabPart {...rest} className={classes("culmen-tabs__tab", className)} />;
}

export function Panel({ className, ...rest }: TabsPanelProps) {
  return <TabsPanelPart {...rest} className={classes("culmen-tabs__panel", className)} />;
}

export function WholeTabs({ label, items, ...rest }: TabsProps) {
  return (
    <Root {...rest}>
      <List aria-label={label}>
        {items.map((item) => (
          <Tab key={item.value} value={item.value} disabled={item.disabled ?? false}>
            {item.label}
          </Tab>
        ))}
      </List>
      {items.map((item) => (
        <Panel key={item.value} value={item.value}>
          {item.content}
        </Panel>
      ))}
    </Root>
  );
}
