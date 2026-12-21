import "@culmen/css/button.css";
import "@culmen/css/menu.css";
import spec from "@culmen/core/specs/menu";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { Menu, type MenuContentProps } from "./menu.tsx";

const Items = () => (
  <>
    <Menu.Group>
      <Menu.GroupLabel>Edit</Menu.GroupLabel>
      <Menu.Item value="rename" icon="edit">
        Rename
      </Menu.Item>
      <Menu.Item value="duplicate" icon="copy">
        Duplicate
      </Menu.Item>
      <Menu.Item value="archive" icon="archive" disabled>
        Archive
      </Menu.Item>
    </Menu.Group>
    <Menu.Separator />
    <Menu.Item value="delete" icon="delete" destructive>
      Delete
    </Menu.Item>
  </>
);

const meta = {
  title: "Components/Overlays/Menu",
  component: Menu.Content,
  parameters: { spec },
  decorators: [withIcons],
  args: { side: "bottom", align: "start" },
  render: (args: MenuContentProps) => (
    <Menu.Root>
      <Menu.Trigger variant="outline">Actions</Menu.Trigger>
      <Menu.Content {...args}>
        <Items />
      </Menu.Content>
    </Menu.Root>
  ),
} satisfies Meta<typeof Menu.Content>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  render: (args) => (
    <div style={{ "min-block-size": "15rem", "min-inline-size": "12rem" }}>
      <Menu.Root defaultOpen>
        <Menu.Trigger variant="outline">Actions</Menu.Trigger>
        <Menu.Content {...args}>
          <Items />
        </Menu.Content>
      </Menu.Root>
    </div>
  ),
};

export const Options: Story = {
  render: (args) => (
    <div style={{ "min-block-size": "17rem", "min-inline-size": "12rem" }}>
      <Menu.Root defaultOpen>
        <Menu.Trigger variant="outline">View</Menu.Trigger>
        <Menu.Content {...args}>
          <Menu.CheckboxItem value="hidden" defaultChecked>
            Show hidden files
          </Menu.CheckboxItem>
          <Menu.CheckboxItem value="extensions">Show extensions</Menu.CheckboxItem>
          <Menu.Separator />
          <Menu.RadioGroup defaultValue="name">
            <Menu.GroupLabel>Sort by</Menu.GroupLabel>
            <Menu.RadioItem value="name">Name</Menu.RadioItem>
            <Menu.RadioItem value="date">Date modified</Menu.RadioItem>
            <Menu.RadioItem value="size">Size</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Root>
    </div>
  ),
};

export const ContextMenu: Story = {
  render: (args) => (
    <Menu.Root>
      <Menu.ContextTrigger
        style={{
          display: "grid",
          "place-items": "center",
          "inline-size": "20rem",
          "block-size": "8rem",
          border: "1px dashed var(--culmen-color-border-default)",
          "border-radius": "var(--culmen-radius-control)",
          color: "var(--culmen-color-fg-muted)",
          "font-family": "var(--culmen-font-family-text)",
        }}
      >
        Right-click or long-press here
      </Menu.ContextTrigger>
      <Menu.Content {...args}>
        <Items />
      </Menu.Content>
    </Menu.Root>
  ),
};

export const Submenu: Story = {
  render: (args) => (
    <div style={{ "min-block-size": "12rem", "min-inline-size": "22rem" }}>
      <Menu.Root defaultOpen>
        <Menu.Trigger variant="outline">Actions</Menu.Trigger>
        <Menu.Content {...args}>
          <Menu.Item value="rename" icon="edit">
            Rename
          </Menu.Item>
          <Menu.Sub defaultOpen>
            <Menu.SubTrigger icon="folder">Move to</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item value="inbox" icon="inbox">
                Inbox
              </Menu.Item>
              <Menu.Item value="archive" icon="archive">
                Archive
              </Menu.Item>
              <Menu.Item value="trash" icon="delete">
                Trash
              </Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
          <Menu.Separator />
          <Menu.Item value="delete" icon="delete" destructive>
            Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    </div>
  ),
};
