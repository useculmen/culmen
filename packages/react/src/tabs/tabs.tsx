"use client";

import { attributeChange } from "@culmen/core";
import { changeFrom, closeTab } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import {
  Tabs as TabsRoot,
  TabsList as TabsListPart,
  TabsPanel as TabsPanelPart,
  TabsTab as TabsTabPart,
} from "@ui-sdk/react/tabs";
import { createContext, use } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import type {
  TabsListProps,
  TabsPanelProps,
  TabsProps,
  TabsRootProps,
  TabsTabProps,
} from "./types.ts";

const ControlledContext = createContext(false);

const stop = (event: Event) => event.stopPropagation();

export function Root({ className, onValueChange, ...rest }: TabsRootProps) {
  return (
    <ControlledContext value={rest.value !== undefined}>
      <TabsRoot
        {...rest}
        onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
        className={classes("culmen-tabs", className)}
      />
    </ControlledContext>
  );
}

export function List({ className, ...rest }: TabsListProps) {
  return <TabsListPart {...rest} className={classes("culmen-tabs__list", className)} />;
}

export function Tab({ className, children, onClose, onKeyDown, ...rest }: TabsTabProps) {
  const isControlled = use(ControlledContext);
  const isClosable = onClose !== undefined && !rest.disabled;
  const closeWith = (reason: string, event: Event, tab: HTMLElement) =>
    closeTab(tab, {
      isControlled,
      close: () => onClose?.(changeFrom(reason, event)),
      apply: flushSync,
    });
  const listen = (element: HTMLElement) => {
    const listening = new AbortController();
    const { signal } = listening;
    element.addEventListener("pointerdown", stop, { signal });
    element.addEventListener("mousedown", stop, { signal });
    element.addEventListener(
      "click",
      (event) => {
        event.stopPropagation();
        event.preventDefault();
        closeWith("close-press", event, element.closest<HTMLElement>("[role=tab]")!);
      },
      { signal },
    );
    return () => listening.abort();
  };
  return (
    <TabsTabPart
      aria-keyshortcuts={isClosable ? "Delete" : undefined}
      {...rest}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!isClosable || event.key !== "Delete" || event.repeat || event.defaultPrevented) return;
        event.stopPropagation();
        event.preventDefault();
        closeWith("delete-key", event.nativeEvent, event.currentTarget);
      }}
      className={classes("culmen-tabs__tab", className)}
    >
      {children}
      {isClosable && (
        <span ref={listen} className="culmen-tabs__close" aria-hidden="true">
          <Icon icon={closeIcon} size="sm" decorative />
        </span>
      )}
    </TabsTabPart>
  );
}

export function Panel({ className, ...rest }: TabsPanelProps) {
  return <TabsPanelPart {...rest} className={classes("culmen-tabs__panel", className)} />;
}

export function WholeTabs({ label, items, onItemClose, ...rest }: TabsProps) {
  return (
    <Root {...rest}>
      <List aria-label={label}>
        {items.map((item) => (
          <Tab
            key={item.value}
            value={item.value}
            disabled={item.disabled ?? false}
            onClose={item.closable ? (details) => onItemClose?.(item.value, details) : undefined}
          >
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
