import "@culmen/css/drawer.css";
import "@culmen/css/icon.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/sidebar";
import iconSprite from "@culmen/icons/sprite.svg?url";
import type { IconName } from "@culmen/icons";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Icon, IconProvider } from "../icon/icon.tsx";
import { Sidebar, type SidebarRootProps } from "./sidebar.tsx";

const destinations: { label: string; icon: IconName; badge?: string }[] = [
  { label: "Home", icon: "home" },
  { label: "Inbox", icon: "inbox", badge: "12" },
  { label: "Projects", icon: "folder" },
  { label: "Reports", icon: "chart-bar" },
  { label: "Team", icon: "users" },
];

const Shell = (props: SidebarRootProps & { defaultOpen?: boolean }) => (
  <Sidebar.Provider
    defaultOpen={props.defaultOpen ?? true}
    style={{
      "--culmen-sidebar-height": "22rem",
      "--culmen-sidebar-breakpoint": "20rem",
      "inline-size": "23rem",
    }}
  >
    <Sidebar.Root
      {...(props.side ? { side: props.side } : {})}
      {...(props.variant ? { variant: props.variant } : {})}
      {...(props.collapsible ? { collapsible: props.collapsible } : {})}
    >
      <Sidebar.Content>
        <Sidebar.Group label="Workspace">
          <Sidebar.Menu>
            <For each={destinations}>
              {(item, index) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuLink
                    href="#"
                    icon={<Icon name={item.icon} decorative />}
                    current={index() === 1}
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
              )}
            </For>
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Rail />
    </Sidebar.Root>
    <Sidebar.Inset>
      <div style={{ padding: "0.5rem", display: "flex", gap: "0.5rem", "align-items": "center" }}>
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
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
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
