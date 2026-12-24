import "@culmen/css/drawer.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import {
  describeSidebar,
  describeSidebarSections,
  sidebarFixture,
  sidebarSectionsFixture,
  type SidebarContract,
} from "@culmen/conformance/sidebar";
import { render } from "@solidjs/web";
import type { ChangeDetails } from "@culmen/core";
import { searchIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { createSignal, flush, For, omit, Show, untrack } from "solid-js";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { SidebarSections } from "./sections.tsx";
import { Sidebar, useSidebar } from "./sidebar.tsx";

function Action(props: NonNullable<SidebarContract["action"]>) {
  const { setOpenNarrow } = useSidebar();
  return (
    <Sidebar.MenuButton
      aria-expanded={props.expanded === undefined ? undefined : `${props.expanded}`}
      onClick={() => props.focus && setOpenNarrow(false, props.focus)}
    >
      New chat
    </Sidebar.MenuButton>
  );
}

describeSidebar((props, container) => {
  const rest = omit(props, "defaultOpen", "onOpenChange", "class", "action");
  const dispose = render(
    () => (
      <Sidebar.Provider
        {...(props.class ? { class: props.class } : {})}
        {...(props.defaultOpen === undefined ? {} : { defaultOpen: props.defaultOpen })}
        {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}
      >
        <Sidebar.Root {...rest}>
          <Sidebar.Header />
          <Sidebar.Content>
            <Sidebar.Group label={sidebarFixture.group}>
              <Sidebar.Menu>
                <For each={sidebarFixture.items}>
                  {(item) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        href={item.href}
                        current={"current" in item}
                        icon=""
                        {...("badge" in item ? { badge: item.badge } : {})}
                      >
                        {item.label}
                      </Sidebar.MenuLink>
                      <Show when={"sub" in item && item.sub}>
                        {(sub) => (
                          <Sidebar.SubMenu>
                            <For each={sub()}>
                              {(child) => (
                                <Sidebar.MenuItem>
                                  <Sidebar.MenuLink href={child.href}>
                                    {child.label}
                                  </Sidebar.MenuLink>
                                </Sidebar.MenuItem>
                              )}
                            </For>
                          </Sidebar.SubMenu>
                        )}
                      </Show>
                    </Sidebar.MenuItem>
                  )}
                </For>
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Footer>
            <Show when={props.action}>{(action) => <Action {...action()} />}</Show>
          </Sidebar.Footer>
        </Sidebar.Root>
        <Sidebar.Inset>
          <Sidebar.Trigger label={sidebarFixture.trigger} />
        </Sidebar.Inset>
      </Sidebar.Provider>
    ),
    container,
  );
  flush();
  return dispose;
});

describeSidebarSections((props, container) => {
  const dispose = render(() => {
    const [order, setOrder] = createSignal<readonly string[]>(["pinned", "research"]);
    const [chosen, setChosen] = createSignal<readonly string[]>([]);
    const [selecting, setSelecting] = createSignal(untrack(() => props.selecting));
    const change = (details: ChangeDetails, apply: () => void) => {
      props.onChange?.(details);
      if (!details.canceled) apply();
    };
    return (
      <Sidebar.Provider defaultOpen={!props.collapsed}>
        <Sidebar.Root aria-label="Chats" collapsible={props.collapsed ? "icon" : "offcanvas"}>
          <Sidebar.Content>
            <Sidebar.Selection
              active={selecting()}
              value={chosen()}
              onValueChange={(value, details) => change(details, () => setChosen(value))}
            >
              <SidebarSections
                sections={order().map((id) => sidebarSectionsFixture.find((one) => one.id === id)!)}
                onOrderChange={(value, details) => change(details, () => setOrder(value))}
              >
                {(section) => (
                  <Sidebar.Group
                    label={section().label}
                    collapsible
                    defaultOpen={!props.collapsed}
                    onOpenChange={(_open, details) => props.onChange?.(details)}
                  >
                    <Sidebar.Menu>
                      <For each={section().chats} keyed={(chat) => chat.id}>
                        {(chat) => (
                          <Sidebar.MenuItem>
                            <Sidebar.Select
                              value={chat().id}
                              aria-label={`Select ${chat().title}`}
                            />
                            <Sidebar.MenuLink href="#" icon="" unread={"unread" in chat()}>
                              {chat().title}
                            </Sidebar.MenuLink>
                            <Sidebar.ItemActions>
                              <Sidebar.ItemMenu
                                aria-label={`Actions for ${chat().title}`}
                                onKeyDown={() => props.onMenuKeyDown?.()}
                                items={[
                                  { id: "rename", label: "Rename", onSelect: props.onSelect },
                                ]}
                              />
                            </Sidebar.ItemActions>
                          </Sidebar.MenuItem>
                        )}
                      </For>
                    </Sidebar.Menu>
                  </Sidebar.Group>
                )}
              </SidebarSections>
            </Sidebar.Selection>
          </Sidebar.Content>
        </Sidebar.Root>
        <button
          type="button"
          aria-label="Select chats"
          onClick={() => setSelecting((before) => !before)}
        />
      </Sidebar.Provider>
    );
  }, container);
  flush();
  return dispose;
});

test("keeps the focus on an entry when the sidebar shrinks to icons and grows again", async () => {
  const dispose = render(
    () => (
      <Sidebar.Provider style={{ "inline-size": "64rem" }}>
        <Sidebar.Root collapsible="icon">
          <Sidebar.MenuLink href="#inbox" icon="">
            Inbox
          </Sidebar.MenuLink>
        </Sidebar.Root>
      </Sidebar.Provider>
    ),
    document.body,
  );
  flush();
  const link = document.querySelector<HTMLElement>("a")!;
  link.focus();
  for (const state of ["collapsed", "expanded"]) {
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(document.querySelector<HTMLElement>(".culmen-sidebar")!.dataset["state"]).toBe(state);
    expect(document.activeElement).toBe(link);
  }
  dispose();
});

const tooltip = () => document.querySelector('[role="tooltip"]:not([hidden])')?.textContent ?? null;

test("names an entry by its own tooltip while only its icon shows", async () => {
  const dispose = render(
    () => (
      <Sidebar.Provider style={{ "inline-size": "64rem" }}>
        <Sidebar.Root collapsible="icon">
          <Sidebar.MenuLink href="#inbox" icon="" tooltip="Inbox of the team">
            Inbox
          </Sidebar.MenuLink>
        </Sidebar.Root>
        <Sidebar.Trigger />
      </Sidebar.Provider>
    ),
    document.body,
  );
  flush();
  const link = document.querySelector<HTMLElement>("a")!;
  expect(link.getAttribute("aria-label")).toBeNull();
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-sidebar__trigger")!);
  expect(link.getAttribute("aria-label")).toBe("Inbox of the team");
  await userEvent.hover(link);
  await expect.poll(tooltip, { timeout: 2000 }).toBe("Inbox of the team");
  await userEvent.keyboard("{Control>}b{/Control}");
  await expect.poll(tooltip).toBeNull();
  expect(link.getAttribute("aria-label")).toBeNull();
  dispose();
});

test("leaves the wait for the next tooltip alone after an entry that shows none", async () => {
  const dispose = render(
    () => (
      <Sidebar.Provider style={{ "inline-size": "64rem" }}>
        <Sidebar.Root collapsible="icon">
          <Sidebar.MenuLink href="#inbox">Inbox</Sidebar.MenuLink>
        </Sidebar.Root>
        <IconButton icon={searchIcon} aria-label="Search" />
      </Sidebar.Provider>
    ),
    document.body,
  );
  flush();
  await userEvent.hover(document.querySelector("a")!);
  await new Promise((resolve) => setTimeout(resolve, 700));
  await userEvent.hover(document.querySelector(".culmen-icon-button")!);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(tooltip()).toBeNull();
  await expect.poll(tooltip, { timeout: 2000 }).toBe("Search");
  dispose();
});
