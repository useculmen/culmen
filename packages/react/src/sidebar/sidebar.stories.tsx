import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import "@culmen/css/icon.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/sidebar";
import { editIcon, deleteIcon, addIcon } from "@culmen/icons";
import type { IconName } from "@culmen/icons";
import { useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { Sidebar, SidebarSections } from "./index.ts";
import type { SidebarRootProps, SidebarSection } from "./types.ts";

const destinations: { label: string; icon: IconName; badge?: string }[] = [
  { label: "Home", icon: "home" },
  { label: "Inbox", icon: "inbox", badge: "12" },
  { label: "Projects", icon: "folder" },
  { label: "Reports", icon: "chart" },
  { label: "Team", icon: "people" },
];

const Shell = (props: SidebarRootProps & { defaultOpen?: boolean }) => (
  <Sidebar.Provider
    defaultOpen={props.defaultOpen ?? true}
    style={
      {
        "--culmen-sidebar-height": "22rem",
        "--culmen-sidebar-breakpoint": "20rem",
        inlineSize: "23rem",
      } as CSSProperties
    }
  >
    <Sidebar.Root
      {...(props.side ? { side: props.side } : {})}
      {...(props.variant ? { variant: props.variant } : {})}
      {...(props.collapsible ? { collapsible: props.collapsible } : {})}
    >
      <Sidebar.Content>
        <Sidebar.Group label="Workspace">
          <Sidebar.Menu>
            {destinations.map((item, index) => (
              <Sidebar.MenuItem key={item.label}>
                <Sidebar.MenuLink
                  href="#"
                  icon={<Icon icon={item.icon} decorative />}
                  current={index === 1}
                  {...(item.badge ? { badge: item.badge } : {})}
                >
                  {item.label}
                </Sidebar.MenuLink>
                {item.label === "Projects" && (
                  <Sidebar.SubMenu>
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink href="#">Culmen</Sidebar.MenuLink>
                    </Sidebar.MenuItem>
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink href="#">Meridian</Sidebar.MenuLink>
                    </Sidebar.MenuItem>
                  </Sidebar.SubMenu>
                )}
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Rail />
    </Sidebar.Root>
    <Sidebar.Inset>
      <div style={{ padding: "0.5rem", display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <Sidebar.Trigger />
        <strong>Inbox</strong>
      </div>
    </Sidebar.Inset>
  </Sidebar.Provider>
);

const meta = {
  title: "Components/Navigation/Sidebar",
  component: Sidebar.Root,
  parameters: { spec },
  render: (args) => <Shell {...args} />,
} satisfies Meta<typeof Sidebar.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Floating: Story = { args: { variant: "floating" } };

export const Inset: Story = { args: { variant: "inset" } };

export const EndSide: Story = { args: { side: "end" } };

export const CollapsedToIcons: Story = {
  args: { collapsible: "icon" },
  render: (args) => <Shell {...args} defaultOpen={false} />,
};

interface Chat {
  id: string;
  title: string;
  unread?: boolean;
}

const folders: readonly (SidebarSection & { chats: readonly Chat[] })[] = [
  {
    id: "pinned",
    label: "Pinned",
    chats: [
      { id: "launch", title: "Launch plan" },
      { id: "names", title: "Names for the new release", unread: true },
    ],
  },
  {
    id: "research",
    label: "Research",
    chats: [
      { id: "interviews", title: "Notes from the interviews in March" },
      { id: "prices", title: "Price comparison" },
    ],
  },
  { id: "archive", label: "Archive", chats: [{ id: "old", title: "Old drafts" }] },
];

const chatList =
  (first: readonly string[] = []) =>
  () => {
    const [order, setOrder] = useState(folders.map(({ id }) => id));
    const [selecting, setSelecting] = useState(first.length > 0);
    const [chosen, setChosen] = useState(first);
    const sections = order.map((id) => folders.find((folder) => folder.id === id)!);
    const stop = () => {
      setSelecting(false);
      setChosen([]);
    };
    return (
      <Sidebar.Provider
        style={
          {
            "--culmen-sidebar-height": "26rem",
            "--culmen-sidebar-breakpoint": "20rem",
            inlineSize: "23rem",
          } as CSSProperties
        }
      >
        <Sidebar.Root aria-label="Chats">
          <Sidebar.Content>
            <Sidebar.Selection active={selecting} value={chosen} onValueChange={setChosen}>
              <SidebarSections sections={sections} onOrderChange={setOrder}>
                {(section) => (
                  <Sidebar.Group
                    label={section.label}
                    collapsible
                    defaultOpen={section.id !== "archive"}
                    actions={
                      <Sidebar.ItemMenu
                        icon={addIcon}
                        aria-label={`Add to ${section.label}`}
                        items={[{ id: "chat", label: "New chat", onSelect: () => {} }]}
                      />
                    }
                  >
                    <Sidebar.Menu>
                      {section.chats.map((chat) => (
                        <Sidebar.MenuItem key={chat.id}>
                          <Sidebar.Select value={chat.id} aria-label={`Select ${chat.title}`} />
                          <Sidebar.MenuLink
                            href="#"
                            current={chat.id === "launch"}
                            unread={chat.unread ?? false}
                          >
                            {chat.title}
                          </Sidebar.MenuLink>
                          <Sidebar.ItemActions>
                            <Sidebar.ItemMenu
                              aria-label={`Actions for ${chat.title}`}
                              items={[
                                {
                                  id: "rename",
                                  label: "Rename",
                                  icon: editIcon,
                                  onSelect: () => {},
                                },
                                {
                                  id: "select",
                                  label: "Select",
                                  onSelect: () => {
                                    setSelecting(true);
                                    setChosen([chat.id]);
                                  },
                                },
                                {
                                  id: "delete",
                                  label: "Delete",
                                  icon: deleteIcon,
                                  onSelect: () => {},
                                },
                              ]}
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
          {selecting && (
            <Sidebar.Footer>
              <span role="status">{chosen.length} selected</span>
              <Button variant="outline" size="sm" onClick={stop}>
                Done
              </Button>
            </Sidebar.Footer>
          )}
        </Sidebar.Root>
        <Sidebar.Inset>
          <div style={{ padding: "0.5rem" }}>
            <Sidebar.Trigger />
          </div>
        </Sidebar.Inset>
      </Sidebar.Provider>
    );
  };

export const Chats: Story = { render: chatList() };

export const SelectingChats: Story = { render: chatList(["names"]) };
