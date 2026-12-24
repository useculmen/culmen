import "@culmen/css/drawer.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import {
  describeSidebar,
  describeSidebarSections,
  sidebarFixture,
  sidebarSectionsFixture,
  type SidebarContract,
  type SidebarSectionsContract,
} from "@culmen/conformance/sidebar";
import type { ChangeDetails } from "@culmen/core";
import { searchIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/index.ts";
import { memo, useState } from "react";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Sidebar, SidebarSections, useSidebar } from "./index.ts";

function Action({ expanded, focus }: NonNullable<SidebarContract["action"]>) {
  const { setOpenNarrow } = useSidebar();
  return (
    <Sidebar.MenuButton
      aria-expanded={expanded}
      onClick={() => focus && setOpenNarrow(false, focus)}
    >
      New chat
    </Sidebar.MenuButton>
  );
}

describeSidebar(({ class: className, defaultOpen, onOpenChange, action, ...props }, container) =>
  mount(
    <Sidebar.Provider className={className} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <Sidebar.Root {...props}>
        <Sidebar.Header />
        <Sidebar.Content>
          <Sidebar.Group label={sidebarFixture.group}>
            <Sidebar.Menu>
              {sidebarFixture.items.map((item) => (
                <Sidebar.MenuItem key={item.href}>
                  <Sidebar.MenuLink
                    href={item.href}
                    current={"current" in item}
                    icon=""
                    badge={"badge" in item ? item.badge : undefined}
                  >
                    {item.label}
                  </Sidebar.MenuLink>
                  {"sub" in item && (
                    <Sidebar.SubMenu>
                      {item.sub.map((child) => (
                        <Sidebar.MenuItem key={child.href}>
                          <Sidebar.MenuLink href={child.href}>{child.label}</Sidebar.MenuLink>
                        </Sidebar.MenuItem>
                      ))}
                    </Sidebar.SubMenu>
                  )}
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>{action && <Action {...action} />}</Sidebar.Footer>
      </Sidebar.Root>
      <Sidebar.Inset>
        <Sidebar.Trigger label={sidebarFixture.trigger} />
      </Sidebar.Inset>
    </Sidebar.Provider>,
    container,
  ),
);

function Chats({
  selecting: first,
  collapsed = false,
  onChange,
  onSelect,
  onMenuKeyDown,
}: SidebarSectionsContract) {
  const [order, setOrder] = useState<readonly string[]>(["pinned", "research"]);
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [selecting, setSelecting] = useState(first);
  const change = (details: ChangeDetails, apply: () => void) => {
    onChange?.(details);
    if (!details.canceled) apply();
  };
  return (
    <Sidebar.Provider defaultOpen={!collapsed}>
      <Sidebar.Root aria-label="Chats" collapsible={collapsed ? "icon" : "offcanvas"}>
        <Sidebar.Content>
          <Sidebar.Selection
            active={selecting}
            value={chosen}
            onValueChange={(value, details) => change(details, () => setChosen(value))}
          >
            <SidebarSections
              sections={order.map((id) => sidebarSectionsFixture.find((one) => one.id === id)!)}
              onOrderChange={(value, details) => change(details, () => setOrder(value))}
            >
              {(section) => (
                <Sidebar.Group
                  label={section.label}
                  collapsible
                  defaultOpen={!collapsed}
                  onOpenChange={(_open, details) => onChange?.(details)}
                >
                  <Sidebar.Menu>
                    {section.chats.map((chat) => (
                      <Sidebar.MenuItem key={chat.id}>
                        <Sidebar.Select value={chat.id} aria-label={`Select ${chat.title}`} />
                        <Sidebar.MenuLink href="#" icon="" unread={"unread" in chat}>
                          {chat.title}
                        </Sidebar.MenuLink>
                        <Sidebar.ItemActions>
                          <Sidebar.ItemMenu
                            aria-label={`Actions for ${chat.title}`}
                            onKeyDown={() => onMenuKeyDown?.()}
                            items={[{ id: "rename", label: "Rename", onSelect }]}
                          />
                        </Sidebar.ItemActions>
                      </Sidebar.MenuItem>
                    ))}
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
}

describeSidebarSections((props, container) => mount(<Chats {...props} />, container));

test("keeps the focus on an entry when the sidebar shrinks to icons and grows again", async () => {
  const dispose = mount(
    <Sidebar.Provider style={{ inlineSize: "64rem" }}>
      <Sidebar.Root collapsible="icon">
        <Sidebar.MenuLink href="#inbox" icon="">
          Inbox
        </Sidebar.MenuLink>
      </Sidebar.Root>
    </Sidebar.Provider>,
    document.body,
  );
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
  const dispose = mount(
    <Sidebar.Provider style={{ inlineSize: "64rem" }}>
      <Sidebar.Root collapsible="icon">
        <Sidebar.MenuLink href="#inbox" icon="" tooltip="Inbox of the team">
          Inbox
        </Sidebar.MenuLink>
      </Sidebar.Root>
      <Sidebar.Trigger />
    </Sidebar.Provider>,
    document.body,
  );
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

test("leaves a memoized list of entries alone when the app draws again", () => {
  const drawn = vi.fn();
  function Entry() {
    useSidebar();
    drawn();
    return null;
  }
  const Entries = memo(Entry);
  const { dispose, set } = mountWith(
    0,
    (count) => (
      <Sidebar.Provider onOpenChange={() => {}} data-count={count}>
        <Entries />
      </Sidebar.Provider>
    ),
    document.body,
  );
  const before = drawn.mock.calls.length;
  set(1);
  expect(drawn).toHaveBeenCalledTimes(before);
  dispose();
});

test("is narrow from its first paint in a narrow place", () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.inlineSize = "20rem";
  const dispose = mount(
    <Sidebar.Provider>
      <Sidebar.Root>
        <Sidebar.Content />
      </Sidebar.Root>
    </Sidebar.Provider>,
    host,
  );
  expect(document.querySelector(".culmen-sidebar")).toBeNull();
  dispose();
  host.remove();
});

test("leaves the wait for the next tooltip alone after an entry that shows none", async () => {
  const dispose = mount(
    <Sidebar.Provider style={{ inlineSize: "64rem" }}>
      <Sidebar.Root collapsible="icon">
        <Sidebar.MenuLink href="#inbox">Inbox</Sidebar.MenuLink>
      </Sidebar.Root>
      <IconButton icon={searchIcon} aria-label="Search" />
    </Sidebar.Provider>,
    document.body,
  );
  await userEvent.hover(document.querySelector("a")!);
  await new Promise((resolve) => setTimeout(resolve, 700));
  await userEvent.hover(document.querySelector(".culmen-icon-button")!);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(tooltip()).toBeNull();
  await expect.poll(tooltip, { timeout: 2000 }).toBe("Search");
  dispose();
});
