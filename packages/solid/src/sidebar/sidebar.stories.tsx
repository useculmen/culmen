import "@culmen/css/drawer.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import spec from "@culmen/core/specs/sidebar";
import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Sidebar, type SidebarRootProps } from "./sidebar.tsx";

const icon = (...paths: string[]) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <For each={paths}>{(d) => <path d={d} />}</For>
  </svg>
);

const destinations: { label: string; icon: () => JSX.Element; badge?: string }[] = [
  {
    label: "Home",
    icon: () => icon("M5 12h-2l9 -9l9 9h-2", "M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7"),
  },
  {
    label: "Inbox",
    badge: "12",
    icon: () =>
      icon(
        "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z",
        "M4 13h3l3 3h4l3 -3h3",
      ),
  },
  {
    label: "Projects",
    icon: () =>
      icon("M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2"),
  },
  {
    label: "Reports",
    icon: () => icon("M4 20v-6", "M10 20v-12", "M16 20v-8", "M22 20h-20"),
  },
  {
    label: "Team",
    icon: () =>
      icon(
        "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
        "M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2",
        "M16 3.13a4 4 0 0 1 0 7.75",
      ),
  },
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
                    icon={item.icon()}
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
