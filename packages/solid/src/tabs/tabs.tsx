import type { ComponentProps } from "solid-js";
import { createContext, flush, For, omit, Show, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Tabs as UiTabs,
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
} from "@ui-sdk/solid/tabs";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tabs";
import { closeTab } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import { attributeChanges, callHandler, changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";

type TabsSpecProps = SpecProps<typeof spec>;

type Classed<P> = Omit<P, "class"> & { class?: string };

export type TabsOrientation = NonNullable<TabsSpecProps["orientation"]>;
export type TabsActivation = NonNullable<TabsSpecProps["activation"]>;

export type TabsRootProps = Classed<Omit<ComponentProps<typeof UiTabs>, keyof TabsSpecProps>> &
  TabsSpecProps;
export type TabsListProps = Classed<ComponentProps<typeof UiTabsList>> & {
  "aria-label": string;
};
export type TabsTabProps = Classed<
  Omit<ComponentProps<typeof UiTabsTab>, "children" | "onClose">
> & {
  children?: JSX.Element;
  onClose?: (details: ChangeDetails) => void;
};
export type TabsPanelProps = Classed<ComponentProps<typeof UiTabsPanel>>;

const ControlledContext = createContext({ controlled: false });

function Root(props: TabsRootProps) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class");
  return (
    <ControlledContext
      value={{
        get controlled() {
          return props.value !== undefined;
        },
      }}
    >
      <UiTabs {...rest} class={["culmen-tabs", props.class]} />
    </ControlledContext>
  );
}

function List(props: TabsListProps) {
  const rest = omit(props, "class");
  return <UiTabsList {...rest} class={["culmen-tabs__list", props.class]} />;
}

function Tab(props: TabsTabProps) {
  const rest = omit(props, "class", "children", "onClose", "onKeyDown");
  const root = useContext(ControlledContext);
  const closeWith = (reason: string) => (event: Event) => {
    event.stopPropagation();
    if (event.type !== "click" && event.type !== "keydown") return;
    event.preventDefault();
    const tab = (event.currentTarget as HTMLElement).closest<HTMLElement>("[role=tab]")!;
    closeTab(tab, {
      isControlled: root.controlled,
      close: () => props.onClose?.(changeFrom(reason, event)),
      apply: (change) => {
        change();
        flush();
      },
    });
  };
  const listen = (element: HTMLElement) => {
    const close = closeWith("close-press");
    for (const type of ["pointerdown", "mousedown", "click"]) element.addEventListener(type, close);
  };
  return (
    <UiTabsTab
      aria-keyshortcuts={props.onClose && !props.disabled ? "Delete" : undefined}
      {...rest}
      onKeyDown={(event: KeyboardEvent) => {
        callHandler(props.onKeyDown, event);
        if (
          props.onClose &&
          !props.disabled &&
          event.key === "Delete" &&
          !event.repeat &&
          !event.defaultPrevented
        )
          closeWith("delete-key")(event);
      }}
      class={["culmen-tabs__tab", props.class]}
    >
      {props.children}
      <Show when={props.onClose && !props.disabled}>
        <span ref={listen} class="culmen-tabs__close" aria-hidden="true">
          <Icon icon={closeIcon} size="sm" decorative />
        </span>
      </Show>
    </UiTabsTab>
  );
}

function Panel(props: TabsPanelProps) {
  const rest = omit(props, "class");
  return <UiTabsPanel {...rest} class={["culmen-tabs__panel", props.class]} />;
}

export interface TabsItem {
  value: string;
  label: JSX.Element;
  content: JSX.Element;
  disabled?: boolean;
  closable?: boolean;
}

export interface TabsProps extends Omit<TabsRootProps, "children"> {
  label: string;
  items: readonly TabsItem[];
  onItemClose?: (value: string, details: ChangeDetails) => void;
}

function WholeTabs(props: TabsProps) {
  const rest = omit(props, "label", "items", "onItemClose");
  return (
    <Root {...rest}>
      <List aria-label={props.label}>
        <For each={props.items} keyed={(item) => item.value}>
          {(item) => (
            <Tab
              value={item().value}
              disabled={item().disabled ?? false}
              {...(item().closable
                ? {
                    onClose: (details: ChangeDetails) => props.onItemClose?.(item().value, details),
                  }
                : {})}
            >
              {item().label}
            </Tab>
          )}
        </For>
      </List>
      <For each={props.items} keyed={(item) => item.value}>
        {(item) => <Panel value={item().value}>{item().content}</Panel>}
      </For>
    </Root>
  );
}

export const Tabs = Object.assign(WholeTabs, { Root, List, Tab, Panel });
